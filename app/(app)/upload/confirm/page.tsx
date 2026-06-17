'use client'
import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icons'

interface ConfirmFormState {
  customer_name: string
  phone: string
  appointment_date: string
  appointment_time: string
  service_name: string
  memo: string
  visit_completed: boolean
}

const emptyForm: ConfirmFormState = {
  customer_name: '',
  phone: '',
  appointment_date: '',
  appointment_time: '',
  service_name: '',
  memo: '',
  visit_completed: false,
}

function readInitialOcr(): {
  forms: ConfirmFormState[]
  confidence: Array<Record<string, number>>
  clearStored: boolean
} {
  if (typeof window === 'undefined') {
    return { forms: [{ ...emptyForm }], confidence: [{}], clearStored: false }
  }

  const stored = window.sessionStorage.getItem('ocrItems')
  if (!stored) {
    return { forms: [{ ...emptyForm }], confidence: [{}], clearStored: false }
  }

  try {
    const parsed = JSON.parse(stored) as Array<Record<string, unknown>>
    const items = parsed.length > 0 ? parsed : [{}]

    return {
      forms: items.map(item => ({
        customer_name: (item.customer_name as string) || '',
        phone: (item.phone as string) || '',
        appointment_date: (item.appointment_date as string) || '',
        appointment_time: (item.appointment_time as string) || '',
        service_name: (item.service_name as string) || '',
        memo: (item.memo as string) || '',
        visit_completed: false,
      })),
      confidence: items.map(item => (item.confidence as Record<string, number>) || {}),
      clearStored: true,
    }
  } catch {
    return { forms: [{ ...emptyForm }], confidence: [{}], clearStored: true }
  }
}

function ConfirmForm() {
  const router = useRouter()
  const params = useSearchParams()
  const captureId = params.get('captureId')

  const [initialOcr] = useState(readInitialOcr)
  const [forms, setForms] = useState(initialOcr.forms)
  const [activeIndex, setActiveIndex] = useState(0)
  const [confidence] = useState<Array<Record<string, number>>>(initialOcr.confidence)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialOcr.clearStored) {
      sessionStorage.removeItem('ocrItems')
    }
  }, [initialOcr.clearStored])

  const form = forms[activeIndex] ?? emptyForm
  const activeConfidence = confidence[activeIndex] ?? {}
  const isLowConf = (field: string) => (activeConfidence[field] ?? 1) < 0.7
  const needsReviewCount = forms.filter((_, index) => {
    const conf = confidence[index] ?? {}
    return ['customer_name', 'appointment_date', 'appointment_time', 'service_name'].some(field => (conf[field] ?? 1) < 0.7)
  }).length

  function updateForm(patch: Partial<ConfirmFormState>) {
    setForms(prev => prev.map((item, index) => index === activeIndex ? { ...item, ...patch } : item))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/captures/${captureId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: forms }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '저장 실패'); return }
      router.push('/?saved=1')
    } catch {
      setError('저장 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-5 px-4 py-6">
      <Card className="border-teal-100 bg-teal-50">
        <div className="flex items-start gap-3">
          <Icon name="spark" className="mt-0.5 h-5 w-5 text-teal-800" />
          <div>
            <p className="text-sm font-extrabold text-teal-900">AI가 {forms.length}명으로 읽었어요</p>
            <p className="mt-1 text-xs leading-5 text-teal-700">
              {needsReviewCount > 0 ? `${needsReviewCount}명은 노란 항목만 확인하면 됩니다.` : '바로 저장해도 괜찮아 보입니다.'}
            </p>
          </div>
        </div>
      </Card>

      {forms.length > 1 && (
        <div className="space-y-2">
          <p className="text-sm font-extrabold text-slate-800">추출된 고객</p>
          <div className="grid gap-2">
            {forms.map((item, index) => {
              const selected = activeIndex === index
              const hasWarning = ['customer_name', 'appointment_date', 'appointment_time', 'service_name']
                .some(field => ((confidence[index] ?? {})[field] ?? 1) < 0.7)
              return (
                <button
                  key={`${item.customer_name}-${index}`}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`rounded-lg border p-3 text-left transition ${
                    selected ? 'border-teal-800 bg-white shadow-sm' : 'border-slate-200 bg-white/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900">{item.customer_name || `고객 ${index + 1}`}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.appointment_date || '날짜 미확인'} · {item.service_name || '서비스 미확인'}</p>
                    </div>
                    {hasWarning ? <Badge label="확인 필요" color="yellow" /> : <Badge label="확인됨" color="green" />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <p className="text-sm font-extrabold text-slate-800">{activeIndex + 1}번째 고객 정보 확인</p>
          <p className="mt-1 text-xs text-slate-500">노란 항목은 AI 신뢰도가 낮아 직접 확인이 필요합니다.</p>
        </div>

      <Input label="고객명 *" value={form.customer_name} warning={isLowConf('customer_name')}
        onChange={e => updateForm({ customer_name: e.target.value })} required />
      <Input label="연락처" value={form.phone}
        onChange={e => updateForm({ phone: e.target.value })} placeholder="010-0000-0000" />
      <Input label="예약일 *" type="date" value={form.appointment_date} warning={isLowConf('appointment_date')}
        onChange={e => updateForm({ appointment_date: e.target.value })} required />
      <Input label="예약 시간" type="time" value={form.appointment_time} warning={isLowConf('appointment_time')}
        onChange={e => updateForm({ appointment_time: e.target.value })} />
      <Input label="서비스명 *" value={form.service_name} warning={isLowConf('service_name')}
        onChange={e => updateForm({ service_name: e.target.value })} required />
      <Input label="메모" value={form.memo}
        onChange={e => updateForm({ memo: e.target.value })} placeholder="특이사항" />

      <label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-700">
        <input type="checkbox" checked={form.visit_completed}
          onChange={e => updateForm({ visit_completed: e.target.checked })}
          className="h-4 w-4 accent-teal-800" />
        이미 방문 완료된 예약입니다
      </label>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}

      <Button type="submit" disabled={loading} fullWidth size="lg">
        {loading ? '저장 중...' : `${forms.length}명 저장하고 연락 태스크 만들기`}
      </Button>
      <Button type="button" variant="ghost" fullWidth onClick={() => router.back()}>
        다시 올리기
      </Button>
    </form>
  )
}

export default function ConfirmPage() {
  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="AI 추출 결과 확인" back />
      <Suspense fallback={<div className="p-8 text-center text-sm font-semibold text-slate-400">로딩 중...</div>}>
        <ConfirmForm />
      </Suspense>
    </div>
  )
}
