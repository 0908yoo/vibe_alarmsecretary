'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { Customer, Appointment } from '@/types'

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    fetch(`/api/customers/${id}`)
      .then(res => {
        if (!res.ok) throw new Error(res.statusText)
        return res.json()
      })
      .then(data => {
        if (cancelled) return
        setCustomer(data.customer)
        setAppointments(data.appointments ?? [])
      })
      .catch(() => {
        if (!cancelled) setCustomer(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  async function handleDelete() {
    if (!confirm(`${customer?.name}님을 삭제하시겠어요?`)) return
    setDeleting(true)
    setError('')

    try {
      const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || '삭제에 실패했습니다')
        return
      }
      router.push('/customers')
    } catch {
      setError('삭제 중 오류가 발생했습니다')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <div className="p-8 text-center text-sm font-semibold text-slate-400">불러오는 중...</div>
  if (!customer) return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="고객 카드" back />
      <div className="p-8 text-center text-sm font-semibold text-slate-400">고객을 찾을 수 없습니다</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="고객 카드" back />
      <div className="flex flex-col gap-4 px-4 py-6">
        <Card>
          <h2 className="text-xl font-extrabold text-slate-950">{customer.name}</h2>
          <p className="text-sm font-medium text-slate-500">{customer.phone_masked || '연락처 없음'}</p>
          <div className="flex gap-1 mt-2">
            {customer.tags?.map(t => <Badge key={t} label={t} color="teal" />)}
          </div>
          {customer.memo && (
            <p className="mt-3 rounded-lg bg-[#f4f8f6] p-3 text-sm leading-6 text-slate-600">{customer.memo}</p>
          )}
        </Card>

        <div>
          <h3 className="mb-2 text-sm font-extrabold text-slate-800">방문 기록</h3>
          {appointments.length === 0 ? (
            <p className="text-sm font-medium text-slate-400">방문 기록이 없습니다</p>
          ) : (
            appointments.map(a => (
              <Card key={a.id} className="mb-2">
                <p className="text-sm font-bold text-slate-900">{a.service_name}</p>
                <p className="text-xs font-medium text-slate-500">
                  {a.appointment_at?.split('T')[0]}{a.visit_completed ? ' · 방문완료' : ''}
                </p>
              </Card>
            ))
          )}
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}

        <Button variant="danger" fullWidth onClick={handleDelete} disabled={deleting}>
          {deleting ? '삭제 중...' : '고객 삭제'}
        </Button>
      </div>
    </div>
  )
}
