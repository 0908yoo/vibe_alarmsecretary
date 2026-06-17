'use client'
import { useState } from 'react'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icons'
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
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="리뷰 답글 생성" />
      <div className="flex flex-col gap-5 px-4 py-6">
        <section>
          <p className="text-xs font-bold text-teal-800">리뷰 리스크 대응</p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight text-slate-950">고객 리뷰에 바로 답할 문구를 만듭니다</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">긍정 리뷰는 재방문 기대를, 부정 리뷰는 사과와 개선 의지를 중심으로 정리합니다.</p>
        </section>

        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">별점</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" onClick={() => setRating(rating === n ? null : n)}
                  className={`h-10 w-10 rounded-lg border text-sm font-bold transition ${rating === n ? 'border-amber-400 bg-amber-400 text-white' : 'border-slate-200 bg-white text-slate-500'}`}>
                  {n}★
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">리뷰 내용 *</label>
            <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} required rows={4}
              placeholder="고객이 남긴 리뷰를 붙여넣어 주세요"
              className="w-full resize-none rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-200" />
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}

          <Button type="submit" disabled={loading || !reviewText.trim()} fullWidth size="lg">
            <Icon name="spark" className="h-5 w-5" />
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
              <Card className="border-red-200 bg-red-50">
                <p className="text-xs font-bold text-red-700">부정 리뷰 대응 주의</p>
                {result.internal_note && (
                  <p className="mt-1 text-xs leading-5 text-red-600">{result.internal_note}</p>
                )}
              </Card>
            )}

            <Card>
              <p className="mb-2 text-xs font-bold text-slate-500">추천 답글</p>
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-800">{result.reply_text}</p>
            </Card>

            <Button onClick={() => handleCopy(result.reply_text)} variant={copied ? 'secondary' : 'primary'} fullWidth>
              <Icon name={copied ? 'check' : 'copy'} className="h-4 w-4" />
              {copied ? '복사됨' : '답글 복사'}
            </Button>

            {result.alternative_reply && (
              <Card className="border-dashed">
                <p className="mb-2 text-xs font-bold text-slate-500">대안 답글</p>
                <p className="text-sm leading-7 text-slate-700">{result.alternative_reply}</p>
                <Button onClick={() => handleCopy(result.alternative_reply)} variant="ghost" className="mt-2 w-full">
                  복사
                </Button>
              </Card>
            )}

            {result.recommended_next_action && (
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs font-bold text-slate-500">다음 행동</p>
                <p className="mt-1 text-sm leading-6 text-slate-700">{result.recommended_next_action}</p>
              </div>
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
