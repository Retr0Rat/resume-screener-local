'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useRouter } from 'next/navigation'
import { uploadResume, screenResume } from '@/lib/api'

export default function UploadPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<'idle' | 'uploading' | 'screening'>('idle')

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0])
      setError(null)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const handleSubmit = async () => {
    if (!file) { setError('Please upload a resume file.'); return }
    if (!jobDescription.trim()) { setError('Please enter a job description.'); return }

    setIsLoading(true)
    setError(null)

    try {
      setStep('uploading')
      const { file_url, filename } = await uploadResume(file)

      setStep('screening')
      const result = await screenResume(file_url, jobDescription, filename)

      router.push(`/results/${result.id}`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      setError(message)
      setIsLoading(false)
      setStep('idle')
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Hero */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-slate-900 mb-3">
          Screen Resumes with AI
        </h1>
        <p className="text-slate-500 text-lg">
          Upload a resume and paste a job description — get an instant AI match score and skills analysis.
        </p>
      </div>

      <div className="space-y-6">
        {/* Dropzone */}
        <div className="card">
          <label className="block text-sm font-semibold text-slate-700 mb-3">
            Resume File <span className="text-red-500">*</span>
          </label>
          <div
            {...getRootProps()}
            className={`relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-150
              ${isDragActive
                ? 'border-brand-500 bg-brand-50'
                : file
                  ? 'border-emerald-400 bg-emerald-50'
                  : 'border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50'
              }`}
          >
            <input {...getInputProps()} />

            {file ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="font-semibold text-emerald-700">{file.name}</p>
                <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(1)} KB — click to replace</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-xl bg-slate-200 flex items-center justify-center">
                  <svg className="w-6 h-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                {isDragActive
                  ? <p className="text-brand-600 font-semibold">Drop it here!</p>
                  : <>
                      <p className="font-semibold text-slate-700">Drag & drop your resume here</p>
                      <p className="text-sm text-slate-400">or click to browse — PDF or DOCX, max 10 MB</p>
                    </>
                }
              </div>
            )}
          </div>
        </div>

        {/* Job Description */}
        <div className="card">
          <label className="block text-sm font-semibold text-slate-700 mb-3">
            Job Description <span className="text-red-500">*</span>
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here — include required skills, responsibilities, and qualifications for best results..."
            rows={8}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800
                       placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500
                       focus:border-transparent resize-none transition"
          />
          <p className="mt-2 text-xs text-slate-400">{jobDescription.length} characters</p>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={isLoading}
          className="btn-primary w-full py-4 text-base"
        >
          {isLoading ? (
            <span className="flex items-center gap-3">
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              {step === 'uploading' ? 'Uploading resume…' : 'AI is screening your resume…'}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
              </svg>
              Screen Resume
            </span>
          )}
        </button>

        <p className="text-center text-xs text-slate-400">
          Screening is powered by Ollama running locally on your machine. Results are stored in your PostgreSQL database.
        </p>
      </div>
    </div>
  )
}
