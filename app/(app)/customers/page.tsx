'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icons'
import type { Customer } from '@/types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch('/api/customers')
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(d => setCustomers(d.customers))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="고객 목록" rightHref="/customers/new" rightLabel="+ 추가" />
      <div className="flex flex-col gap-3 px-4 py-4">
        {loading ? (
          <p className="py-8 text-center text-sm font-semibold text-slate-400">불러오는 중...</p>
        ) : error ? (
          <p className="py-8 text-center text-sm font-semibold text-red-600">불러오기 실패</p>
        ) : customers.length === 0 ? (
          <Card className="mt-3 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
              <Icon name="customers" className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">아직 고객 카드가 없습니다</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">예약 캡처를 올리면 고객과 방문 기록이 자동으로 쌓입니다.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/upload" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-teal-800 px-3 text-sm font-bold text-white">캡처 올리기</Link>
              <Link href="/customers/new" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-teal-200 bg-white px-3 text-sm font-bold text-teal-800">직접 추가</Link>
            </div>
          </Card>
        ) : (
          customers.map(c => (
            <Link key={c.id} href={`/customers/${c.id}`}>
              <Card className="flex items-center justify-between transition hover:border-teal-200">
                <div>
                  <p className="font-extrabold text-slate-900">{c.name}</p>
                  <p className="text-xs font-medium text-slate-500">{c.phone_masked || '연락처 없음'}</p>
                  <div className="flex gap-1 mt-1">
                    {c.tags?.map(tag => <Badge key={tag} label={tag} color="teal" />)}
                  </div>
                </div>
                <span className="text-lg font-bold text-slate-300">›</span>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
