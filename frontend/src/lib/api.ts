import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

const client = axios.create({
  baseURL: API_URL,
  timeout: 120_000,
})

export interface UploadResponse {
  file_url: string
  filename: string
}

export interface ScreeningResult {
  id: number
  score: number
  summary: string
  matched_skills: string[]
  missing_skills: string[]
  recommendation: 'Strong Match' | 'Possible Match' | 'Not a Match'
  resume_filename: string
  created_at: string
}

export async function uploadResume(file: File): Promise<UploadResponse> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await client.post<UploadResponse>('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function screenResume(
  file_url: string,
  job_description: string,
  filename?: string
): Promise<ScreeningResult> {
  const { data } = await client.post<ScreeningResult>('/screen', {
    file_url,
    job_description,
    filename,
  })
  return data
}

export async function getResult(id: string | number): Promise<ScreeningResult> {
  const { data } = await client.get<ScreeningResult>(`/results/${id}`)
  return data
}
