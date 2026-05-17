import os
import json
import re
import logging
from typing import Optional
import ollama
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL    = os.getenv("OLLAMA_MODEL", "llama3.2")

SYSTEM_PROMPT = (
    "You are an expert technical recruiter. Analyze the resume against the job description "
    "and return ONLY a JSON object with: score (0-100), summary (2-3 sentences), "
    "matched_skills (array), missing_skills (array), recommendation "
    "(one of: Strong Match, Possible Match, Not a Match)"
)

DEFAULT_ERROR_RESPONSE = {
    "score": 0,
    "summary": "The AI was unable to analyze this resume. Please try again.",
    "matched_skills": [],
    "missing_skills": [],
    "recommendation": "Not a Match",
}


def _extract_json(text: str) -> Optional[dict]:
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass

    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    return None


def _validate_result(data: dict) -> dict:
    valid_recommendations = {"Strong Match", "Possible Match", "Not a Match"}

    score = max(0, min(100, int(data.get("score", 0))))
    recommendation = data.get("recommendation", "Not a Match")
    if recommendation not in valid_recommendations:
        recommendation = "Not a Match"

    return {
        "score": score,
        "summary": str(data.get("summary", "No summary provided.")),
        "matched_skills": [str(s) for s in data.get("matched_skills", [])],
        "missing_skills": [str(s) for s in data.get("missing_skills", [])],
        "recommendation": recommendation,
    }


def screen_resume(resume_text: str, job_description: str) -> dict:
    user_message = f"RESUME:\n{resume_text}\n\nJOB DESCRIPTION:\n{job_description}"

    try:
        client = ollama.Client(host=OLLAMA_BASE_URL)
        response = client.chat(
            model=OLLAMA_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user",   "content": user_message},
            ],
            options={"temperature": 0.1},
        )
        raw_text = response["message"]["content"]
        logger.debug("Ollama raw response: %s", raw_text)

        parsed = _extract_json(raw_text)
        if parsed is None:
            logger.warning("Could not extract JSON from Ollama response.")
            return DEFAULT_ERROR_RESPONSE

        return _validate_result(parsed)

    except Exception as exc:
        logger.error("Ollama screening failed: %s", exc, exc_info=True)
        return DEFAULT_ERROR_RESPONSE
