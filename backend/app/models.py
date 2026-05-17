from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class UploadResponse(BaseModel):
    file_url: str
    filename: str


class ScreenRequest(BaseModel):
    file_url: str
    job_description: str
    filename: Optional[str] = None


class ScreeningResult(BaseModel):
    id: int
    score: int
    summary: str
    matched_skills: list[str]
    missing_skills: list[str]
    recommendation: str
    resume_filename: str
    created_at: datetime
