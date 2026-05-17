'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getResult } from '@/lib/api'

interface ScreeningResult {
  id: number
  score: number
  summary: string
  matched_skills: string[]
  missing_skills: string[]
  recommendation: 'Strong Match' | 'Possible Match' | 'Not a Match'
  resume_filename: string
  created_at: string
}

function CircularScore({ score }: { score: number }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  const color =
    score >= 75 ? '#10b981' :
    score >= 50 ? '#f59e0b' :
    '#ef4444'

  return (
    <div className="flex flex-col items-center">
      <svg width="140" height="140" className="drop-shadow-sm">
        {/* Track */}
        <circle
          cx="70" cy="70" r={radius}
          stroke="#e2e8f0" strokeWidth="10"
          fill="none"
        />
        {/* Progress */}
        <circle
          cx="70" cy="70" r={radius}
          stroke={color} strokeWidth="10"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 70 70)"
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
        {/* Score text */}
        <text x="70" y="65" textAnchor="middle" fill="#0f172a"
          fontSize="28" fontWeight="700" fontFamily="Inter, sans-serif">
          {score}
        </text>
        <text x="70" y="85" textAnchor="middle" fill="#94a3b8"
          fontSize="12" fontFamily="Inter, sans-serif">
          / 100
        </text>
      </svg>
      <p className="text-sm font-medium text-slate-500 mt-1">AI Match Score</p>
    </div>
  )
}

function RecommendationBadge({ recommendation }: { recommendation: string }) {
  const config = {
    'Strong Match': {
      bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300',
      icon: '✓', dot: 'bg-emerald-500',
    },
    'Possible Match': {
      bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-300',
      icon: '~', dot: 'bg-yellow-500',
    },
    'Not a Match': {
      bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300',
      icon: '✗', dot: 'bg-red-500',
    },
  }[recommendation] ?? {
    bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300',
    icon: '?', dot: 'bg-slate-400',
  }

  return (
    <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border ${config.bg} ${config.text} ${config.border}`}>
      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
      {recommendation}
    </span>
  )
}

export default function ResultsPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [result, setResult] = useState<ScreeningResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    getResult(id)
      .then(setResult)
      .catch(() => setError('Failed to load screening result. Please check the ID and try again.'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <svg className="animate-spin w-10 h-10 text-brand-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        <p className="text-slate-500 font-medium">Loading screening result…</p>
      </div>
    )
  }

  if (error || !result) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Result Not Found</h2>
        <p className="text-slate-500 mb-6">{error}</p>
        <button onClick={() => router.push('/')} className="btn-primary">
          Screen Another Resume
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          New Screening
        </button>
        <span className="text-xs text-slate-400">
          Result #{result.id} · {new Date(result.created_at).toLocaleString()}
        </span>
      </div>

      {/* Score card */}
      <div className="card flex flex-col sm:flex-row items-center gap-8">
        <CircularScore score={result.score} />
        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">
            Screening Result
          </p>
          <p className="text-slate-700 text-sm leading-relaxed mb-4">{result.summary}</p>
          <RecommendationBadge recommendation={result.recommendation} />
          <p className="mt-3 text-xs text-slate-400">
            Resume: <span className="font-medium text-slate-600">{result.resume_filename}</span>
          </p>
        </div>
      </div>

      {/* Skills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Matched */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center">
              <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-slate-700">Matched Skills</h3>
            <span className="ml-auto text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {result.matched_skills.length}
            </span>
          </div>
          {result.matched_skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {result.matched_skills.map((skill) => (
                <span key={skill} className="badge-green">{skill}</span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">No matched skills found</p>
          )}
        </div>

        {/* Missing */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center">
              <svg className="w-3 h-3 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-slate-700">Missing Skills</h3>
            <span className="ml-auto text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
              {result.missing_skills.length}
            </span>
          </div>
          {result.missing_skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {result.missing_skills.map((skill) => (
                <span key={skill} className="badge-red">{skill}</span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">No missing skills identified</p>
          )}
        </div>
      </div>

      {/* CTA */}
      <div className="text-center pt-2">
        <button onClick={() => router.push('/')} className="btn-primary">
          Screen Another Resume
        </button>
      </div>
    </div>
  )
}
