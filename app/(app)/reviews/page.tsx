'use client'
import { useState } from 'react'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import type { Sentiment, RiskLevel } from '@/types'

interface ReviewResult {
  sentiment: Sentiment
  risk_level: RiskLevel
  reply_text: string
  alternative_reply: string
  internal_note: string
  recommended_next_action: string
}

const riskColors: Record<RiskLevel, 'green' | 'yellow' | 'red'> = {
  low: 'green', medium: 'yellow', high: 'red',
}
const riskLabels: Record<RiskLevel, string> = {
  low: '낮음', medium: '주의', high: '위험',
}
const sentimentLabels: Record<Sentiment, string> = {
  positive: '긍정', neutral: '중립', negative: '부정',
}
const sentimentColors: Record<Sentiment, 'green' | 'gray' | 'red'> = {
  positive: 'green', neutral: 'gray', negative: 'red',
}

export default function ReviewsPage() {
  const [reviewText, setReviewText] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [result, setResult] = useState<ReviewResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/reviews/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ review_text: reviewText, rating }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '생성 실패'); return }
      setResult(data)
    } catch {
      setError('오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy(text: string) {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="리뷰 답글 생성" />
      <div className="px-4 py-6 flex flex-col gap-5">
        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">별점</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" onClick={() => setRating(rating === n ? null : n)}
                  className={`w-10 h-10 rounded-xl border text-sm font-medium transition ${rating === n ? 'bg-yellow-400 text-white border-yellow-400' : 'bg-white text-gray-400 border-gray-200'}`}>
                  {n}★
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">리뷰 내용 *</label>
            <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} required rows={4}
              placeholder="고객이 남긴 리뷰를 붙여넣어 주세요"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <Button type="submit" disabled={loading || !reviewText.trim()} fullWidth size="lg">
            {loading ? 'AI 답글 작성 중...' : '답글 초안 만들기'}
          </Button>
        </form>

        {result && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Badge label={`감정: ${sentimentLabels[result.sentiment]}`} color={sentimentColors[result.sentiment]} />
              <Badge label={`위험도: ${riskLabels[result.risk_level]}`} color={riskColors[result.risk_level]} />
            </div>

            {result.risk_level === 'high' && (
              <Card className="bg-red-50 border border-red-200">
                <p className="text-xs text-red-600 font-medium">주의 부정 리뷰 주의</p>
                {result.internal_note && (
                  <p className="text-xs text-red-500 mt-1">{result.internal_note}</p>
                )}
              </Card>
            )}

            <Card>
              <p className="text-xs text-gray-400 mb-2">추천 답글</p>
              <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{result.reply_text}</p>
            </Card>

            <Button onClick={() => handleCopy(result.reply_text)} variant={copied ? 'secondary' : 'primary'} fullWidth>
              {copied ? '복사됨' : '답글 복사'}
            </Button>

            {result.alternative_reply && (
              <Card className="border-dashed">
                <p className="text-xs text-gray-400 mb-2">대안 답글</p>
                <p className="text-sm text-gray-700 leading-relaxed">{result.alternative_reply}</p>
                <Button onClick={() => handleCopy(result.alternative_reply)} variant="ghost" className="mt-2 w-full">
                  복사
                </Button>
              </Card>
            )}

            <Button variant="ghost" fullWidth onClick={() => { setResult(null); setReviewText(''); setRating(null) }}>
              새 리뷰 작성
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
