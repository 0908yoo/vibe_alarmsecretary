'use client'
import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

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
  form: ConfirmFormState
  confidence: Record<string, number>
  clearStored: boolean
} {
  if (typeof window === 'undefined') {
    return { form: emptyForm, confidence: {}, clearStored: false }
  }

  const stored = window.sessionStorage.getItem('ocrItems')
  if (!stored) {
    return { form: emptyForm, confidence: {}, clearStored: false }
  }

  try {
    const parsed = JSON.parse(stored) as Array<Record<string, unknown>>
    const item = parsed[0] || {}

    return {
      form: {
        customer_name: (item.customer_name as string) || '',
        phone: (item.phone as string) || '',
        appointment_date: (item.appointment_date as string) || '',
        appointment_time: (item.appointment_time as string) || '',
        service_name: (item.service_name as string) || '',
        memo: (item.memo as string) || '',
        visit_completed: false,
      },
      confidence: (item.confidence as Record<string, number>) || {},
      clearStored: true,
    }
  } catch {
    return { form: emptyForm, confidence: {}, clearStored: true }
  }
}

function ConfirmForm() {
  const router = useRouter()
  const params = useSearchParams()
  const captureId = params.get('captureId')

  const [initialOcr] = useState(readInitialOcr)
  const [form, setForm] = useState(initialOcr.form)
  const [confidence] = useState<Record<string, number>>(initialOcr.confidence)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialOcr.clearStored) {
      sessionStorage.removeItem('ocrItems')
    }
  }, [initialOcr.clearStored])

  const isLowConf = (field: string) => (confidence[field] ?? 1) < 0.7

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/captures/${captureId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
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
    <form onSubmit={handleSave} className="px-4 py-6 flex flex-col gap-4">
      <Card className="bg-indigo-50 border border-indigo-100">
        <p className="text-sm text-indigo-700 font-medium">AI가 이렇게 읽었어요</p>
        <p className="text-xs text-indigo-500 mt-0.5">노란색 항목은 확인이 필요합니다</p>
      </Card>

      <Input label="고객명 *" value={form.customer_name} warning={isLowConf('customer_name')}
        onChange={e => setForm(p => ({ ...p, customer_name: e.target.value }))} required />
      <Input label="연락처" value={form.phone}
        onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="010-0000-0000" />
      <Input label="예약일 *" type="date" value={form.appointment_date} warning={isLowConf('appointment_date')}
        onChange={e => setForm(p => ({ ...p, appointment_date: e.target.value }))} required />
      <Input label="예약 시간" type="time" value={form.appointment_time} warning={isLowConf('appointment_time')}
        onChange={e => setForm(p => ({ ...p, appointment_time: e.target.value }))} />
      <Input label="서비스명 *" value={form.service_name} warning={isLowConf('service_name')}
        onChange={e => setForm(p => ({ ...p, service_name: e.target.value }))} required />
      <Input label="메모" value={form.memo}
        onChange={e => setForm(p => ({ ...p, memo: e.target.value }))} placeholder="특이사항" />

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={form.visit_completed}
          onChange={e => setForm(p => ({ ...p, visit_completed: e.target.checked }))}
          className="w-4 h-4 accent-indigo-600" />
        이미 방문 완료된 예약입니다
      </label>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <Button type="submit" disabled={loading} fullWidth size="lg">
        {loading ? '저장 중...' : '저장하고 연락 태스크 만들기'}
      </Button>
      <Button type="button" variant="ghost" fullWidth onClick={() => router.back()}>
        다시 올리기
      </Button>
    </form>
  )
}

export default function ConfirmPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="AI 추출 결과 확인" back />
      <Suspense fallback={<div className="p-8 text-center text-gray-400">로딩 중...</div>}>
        <ConfirmForm />
      </Suspense>
    </div>
  )
}
