CREATE TABLE IF NOT EXISTS screenings (
    id SERIAL PRIMARY KEY,
    resume_filename VARCHAR(255) NOT NULL,
    job_description TEXT NOT NULL,
    score INTEGER,
    summary TEXT,
    matched_skills TEXT[],
    missing_skills TEXT[],
    recommendation VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
