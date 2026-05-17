import os
import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/resume_screener")


def get_connection():
    return psycopg2.connect(DATABASE_URL)


def save_screening(
    filename: str,
    job_description: str,
    score: int,
    summary: str,
    matched_skills: list[str],
    missing_skills: list[str],
    recommendation: str,
) -> tuple[int, object]:
    sql = """
        INSERT INTO screenings
            (resume_filename, job_description, score, summary,
             matched_skills, missing_skills, recommendation)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        RETURNING id, created_at
    """
    with get_connection() as conn:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(sql, (
                filename, job_description, score, summary,
                matched_skills, missing_skills, recommendation,
            ))
            row = cur.fetchone()
            conn.commit()
    return row["id"], row["created_at"]


def fetch_screening(screening_id: int) -> dict | None:
    sql = """
        SELECT id, resume_filename, job_description, score, summary,
               matched_skills, missing_skills, recommendation, created_at
        FROM screenings
        WHERE id = %s
    """
    with get_connection() as conn:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(sql, (screening_id,))
            row = cur.fetchone()
    return dict(row) if row else None
