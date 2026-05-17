import os
import uuid
import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv
from pathlib import Path

load_dotenv()

AWS_ACCESS_KEY_ID     = os.getenv("AWS_ACCESS_KEY_ID", "")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "")
AWS_BUCKET_NAME       = os.getenv("AWS_BUCKET_NAME", "")
AWS_REGION            = os.getenv("AWS_REGION", "us-east-1")

LOCAL_STORAGE_DIR = Path(__file__).parent.parent.parent / "uploaded_resumes"


def _use_local() -> bool:
    return (
        not AWS_ACCESS_KEY_ID
        or AWS_ACCESS_KEY_ID == "your_aws_access_key"
        or not AWS_SECRET_ACCESS_KEY
        or AWS_SECRET_ACCESS_KEY == "your_aws_secret_key"
        or not AWS_BUCKET_NAME
        or AWS_BUCKET_NAME == "your_bucket_name"
    )


def _get_s3_client():
    return boto3.client(
        "s3",
        region_name=AWS_REGION,
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
    )


def upload_file(file_bytes: bytes, original_filename: str, content_type: str) -> str:
    ext = original_filename.rsplit(".", 1)[-1].lower()
    unique_name = f"{uuid.uuid4()}.{ext}"

    if _use_local():
        LOCAL_STORAGE_DIR.mkdir(exist_ok=True)
        (LOCAL_STORAGE_DIR / unique_name).write_bytes(file_bytes)
        return f"local://{unique_name}"

    key = f"resumes/{unique_name}"
    s3 = _get_s3_client()
    try:
        s3.put_object(Bucket=AWS_BUCKET_NAME, Key=key, Body=file_bytes, ContentType=content_type)
    except ClientError as exc:
        raise RuntimeError(f"S3 upload failed: {exc.response['Error']['Message']}") from exc

    return f"https://{AWS_BUCKET_NAME}.s3.{AWS_REGION}.amazonaws.com/{key}"


def download_file(file_url: str) -> bytes:
    if file_url.startswith("local://"):
        filename = file_url[len("local://"):]
        file_path = LOCAL_STORAGE_DIR / filename
        if not file_path.exists():
            raise RuntimeError(f"Local file not found: {filename}")
        return file_path.read_bytes()

    prefix = f"https://{AWS_BUCKET_NAME}.s3.{AWS_REGION}.amazonaws.com/"
    if not file_url.startswith(prefix):
        raise ValueError(f"Unexpected file URL format: {file_url}")

    key = file_url[len(prefix):]
    s3 = _get_s3_client()
    try:
        response = s3.get_object(Bucket=AWS_BUCKET_NAME, Key=key)
        return response["Body"].read()
    except ClientError as exc:
        raise RuntimeError(f"S3 download failed: {exc.response['Error']['Message']}") from exc
