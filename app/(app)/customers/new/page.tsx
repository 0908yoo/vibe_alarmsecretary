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
    <div className="min-h-screen bg-gray-50">
      <Header title="고객 직접 등록" back />
      <form onSubmit={handleSave} className="px-4 py-6 flex flex-col gap-4">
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

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={form.visit_completed}
            onChange={e => setForm(p => ({ ...p, visit_completed: e.target.checked }))}
            className="w-4 h-4 accent-indigo-600" />
          이미 방문 완료된 예약
        </label>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <Button type="submit" disabled={loading} fullWidth size="lg">
          {loading ? '저장 중...' : '저장하기'}
        </Button>
      </form>
    </div>
  )
}
