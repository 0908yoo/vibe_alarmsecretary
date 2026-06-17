'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export default function NewCustomerPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    service_name: '',
    appointment_date: '',
    appointment_time: '',
    memo: '',
    visit_completed: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '저장 실패'); return }
      router.push('/customers')
    } catch {
      setError('저장 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="고객 직접 등록" back />
      <form onSubmit={handleSave} className="flex flex-col gap-4 px-4 py-6">
        <section className="mb-1">
          <p className="text-xs font-bold text-teal-800">캡처가 없을 때</p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight text-slate-950">고객과 방문일을 직접 추가합니다</h2>
        </section>
        <Input label="고객명 *" value={form.name}
          onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required placeholder="김민지" />
        <Input label="연락처" value={form.phone}
          onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="010-0000-0000" />
        <Input label="서비스명" value={form.service_name}
          onChange={e => setForm(p => ({ ...p, service_name: e.target.value }))} placeholder="젤네일" />
        <Input label="예약일/방문일" type="date" value={form.appointment_date}
          onChange={e => setForm(p => ({ ...p, appointment_date: e.target.value }))} />
        <Input label="시간" type="time" value={form.appointment_time}
          onChange={e => setForm(p => ({ ...p, appointment_time: e.target.value }))} />
        <Input label="메모" value={form.memo}
          onChange={e => setForm(p => ({ ...p, memo: e.target.value }))} placeholder="특이사항" />

        <label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" checked={form.visit_completed}
            onChange={e => setForm(p => ({ ...p, visit_completed: e.target.checked }))}
            className="h-4 w-4 accent-teal-800" />
          이미 방문 완료된 예약
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}

        <Button type="submit" disabled={loading} fullWidth size="lg">
          {loading ? '저장 중...' : '저장하기'}
        </Button>
      </form>
    </div>
  )
}
