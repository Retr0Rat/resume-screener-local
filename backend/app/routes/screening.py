import io
import logging
from pathlib import Path

import fitz
from docx import Document
from fastapi import APIRouter, File, HTTPException, UploadFile

from app.models import ScreenRequest, ScreeningResult, UploadResponse
from app.services.ollama_client import screen_resume
from app.services.s3_client import download_file, upload_file
from app.db.database import fetch_screening, save_screening

logger = logging.getLogger(__name__)

router = APIRouter()

ALLOWED_CONTENT_TYPES = {
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
}


def _extract_text_from_pdf(data: bytes) -> str:
    with fitz.open(stream=data, filetype="pdf") as doc:
        return "\n".join(page.get_text() for page in doc).strip()


def _extract_text_from_docx(data: bytes) -> str:
    doc = Document(io.BytesIO(data))
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip())


def _extract_text(data: bytes, filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        return _extract_text_from_pdf(data)
    if ext == ".docx":
        return _extract_text_from_docx(data)
    raise ValueError(f"Unsupported file type: {ext}")


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.post("/upload", response_model=UploadResponse)
async def upload_resume(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{file.content_type}'. Only PDF and DOCX are accepted.",
        )

    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size exceeds 10 MB limit.")

    try:
        file_url = upload_file(data, file.filename, file.content_type)
    except RuntimeError as exc:
        logger.error("File upload error: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))

    return UploadResponse(file_url=file_url, filename=file.filename)


@router.post("/screen", response_model=ScreeningResult)
async def screen(request: ScreenRequest):
    try:
        resume_bytes = download_file(request.file_url)
    except (RuntimeError, ValueError) as exc:
        logger.error("File download error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc))

    filename = request.filename or request.file_url.split("/")[-1]

    try:
        resume_text = _extract_text(resume_bytes, filename)
    except Exception as exc:
        logger.error("Text extraction error: %s", exc)
        raise HTTPException(status_code=422, detail=f"Could not extract text from file: {exc}")

    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="No readable text found in the uploaded file.")

    analysis = screen_resume(resume_text, request.job_description)

    try:
        screening_id, created_at = save_screening(
            filename=filename,
            job_description=request.job_description,
            score=analysis["score"],
            summary=analysis["summary"],
            matched_skills=analysis["matched_skills"],
            missing_skills=analysis["missing_skills"],
            recommendation=analysis["recommendation"],
        )
    except Exception as exc:
        logger.error("Database save error: %s", exc)
        raise HTTPException(status_code=500, detail=f"Database error: {exc}")

    return ScreeningResult(
        id=screening_id,
        score=analysis["score"],
        summary=analysis["summary"],
        matched_skills=analysis["matched_skills"],
        missing_skills=analysis["missing_skills"],
        recommendation=analysis["recommendation"],
        resume_filename=filename,
        created_at=created_at,
    )


@router.get("/results/{screening_id}", response_model=ScreeningResult)
async def get_result(screening_id: int):
    row = fetch_screening(screening_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Screening result #{screening_id} not found.")

    return ScreeningResult(
        id=row["id"],
        score=row["score"],
        summary=row["summary"],
        matched_skills=row["matched_skills"] or [],
        missing_skills=row["missing_skills"] or [],
        recommendation=row["recommendation"],
        resume_filename=row["resume_filename"],
        created_at=row["created_at"],
    )
