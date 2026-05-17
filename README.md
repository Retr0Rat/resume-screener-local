# AI Resume Screener

An AI-powered resume screening tool that analyzes resumes against job descriptions using a locally running LLM (Ollama), stores results in PostgreSQL, and manages resume files locally or via AWS S3.

---

## Tech Stack

| Layer      | Technology                           |
|------------|--------------------------------------|
| Frontend   | Next.js 14, TypeScript, Tailwind CSS |
| Backend    | FastAPI (Python 3.10+)               |
| Database   | PostgreSQL                           |
| AI / LLM   | Ollama (llama3.2, runs locally)      |
| File Store | Local disk (AWS S3 optional)         |

---

## Folder Structure

```
ai-resume-screener/
├── backend/
│   ├── app/
│   │   ├── main.py              # App entry point, middleware, router registration
│   │   ├── models.py            # Pydantic request/response schemas
│   │   ├── routes/
│   │   │   └── screening.py    # /upload, /screen, /results/{id}, /health
│   │   ├── services/
│   │   │   ├── ollama_client.py # Ollama LLM integration
│   │   │   └── s3_client.py    # File storage (local fallback or S3)
│   │   └── db/
│   │       └── database.py     # PostgreSQL connection and queries
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx             # Upload page with drag-and-drop
│   │   │   ├── results/[id]/page.tsx # Results page
│   │   │   ├── layout.tsx           # Root layout
│   │   │   └── globals.css          # Global styles
│   │   └── lib/
│   │       └── api.ts               # Axios API client
│   ├── .env.example
│   └── package.json
├── database/
│   └── init.sql    # PostgreSQL schema
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.10+
- **PostgreSQL** 14+ running locally
- **Ollama** installed with `llama3.2` pulled — https://ollama.com

---

## Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/your-username/ai-resume-screener.git
cd ai-resume-screener
```

### 2. Set up Ollama

```bash
ollama pull llama3.2
```

Ollama runs as a background service after install and listens on `http://localhost:11434`.

### 3. Set up PostgreSQL

Create the database and apply the schema:

```bash
psql -U postgres -c "CREATE DATABASE resume_screener;"
psql -U postgres -d resume_screener -f database/init.sql
```

### 4. Set up the backend

```bash
cd backend

python -m venv venv
# macOS/Linux:
source venv/bin/activate
# Windows:
venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env
# Edit .env and set your DATABASE_URL at minimum
```

Start the server:

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

### 5. Set up the frontend

```bash
cd frontend

npm install

cp .env.example .env
# NEXT_PUBLIC_API_URL is already set to http://localhost:8000

npm run dev
```

The app will be available at `http://localhost:3000`.

---

## API Endpoints

| Method | Path              | Description                                            |
|--------|-------------------|--------------------------------------------------------|
| GET    | `/health`         | Health check                                           |
| POST   | `/upload`         | Upload a resume file (PDF or DOCX)                     |
| POST   | `/screen`         | Screen a resume against a job description using Ollama |
| GET    | `/results/{id}`   | Fetch a past screening result by ID                    |

### POST `/upload`

**Request:** `multipart/form-data` with field `file` (PDF or DOCX, max 10 MB)

**Response:**
```json
{ "file_url": "local://abc123.pdf", "filename": "resume.pdf" }
```

### POST `/screen`

**Request:**
```json
{
  "file_url": "local://abc123.pdf",
  "job_description": "We are looking for a senior Python engineer..."
}
```

**Response:**
```json
{
  "id": 1,
  "score": 82,
  "summary": "Strong Python background with relevant cloud experience...",
  "matched_skills": ["Python", "AWS", "Docker"],
  "missing_skills": ["Kubernetes", "Go"],
  "recommendation": "Strong Match",
  "resume_filename": "resume.pdf",
  "created_at": "2025-01-01T12:00:00"
}
```

### GET `/results/{id}`

Returns the same shape as `/screen`, fetched from the database.

---

## Limitations

- **Local AI quality**: Ollama runs the model entirely on your machine. Screening accuracy is lower than frontier models like Claude or GPT-4, particularly for nuanced or domain-specific roles.
- **JSON reliability**: Local models occasionally produce malformed JSON. The backend handles this gracefully with a fallback error response, but results may sometimes be incomplete.
- **Model availability**: Ollama must be running before the backend starts. If unavailable, screening requests will fail.
- **Performance**: Large resumes or long job descriptions may increase response times on consumer hardware.

---

## Future Improvements

- **Claude API integration**: Replace Ollama with Anthropic's `claude-sonnet` for significantly better accuracy, consistency, and JSON reliability.
- **Batch screening**: Upload and rank multiple resumes against a single job description in one request.
- **Resume comparison**: Side-by-side ranked comparison of multiple candidates.
- **Export to PDF**: Download a formatted screening report.
- **Authentication**: User accounts so teams can share and manage screening history.
