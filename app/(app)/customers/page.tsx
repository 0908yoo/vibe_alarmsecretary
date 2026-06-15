'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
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
    <div className="min-h-screen bg-gray-50">
      <Header title="고객 목록" rightHref="/customers/new" rightLabel="+ 추가" />
      <div className="px-4 py-4 flex flex-col gap-3">
        {loading ? (
          <p className="text-center text-gray-400 text-sm py-8">불러오는 중...</p>
        ) : error ? (
          <p className="text-center text-red-500 text-sm py-8">불러오기 실패</p>
        ) : customers.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-400 text-sm">등록된 고객이 없습니다</p>
            <Link href="/upload" className="mt-3 inline-block text-indigo-600 text-sm font-medium">캡처 업로드하기 →</Link>
          </div>
        ) : (
          customers.map(c => (
            <Link key={c.id} href={`/customers/${c.id}`}>
              <Card className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800">{c.name}</p>
                  <p className="text-xs text-gray-400">{c.phone_masked || '연락처 없음'}</p>
                  <div className="flex gap-1 mt-1">
                    {c.tags?.map(tag => <Badge key={tag} label={tag} color="indigo" />)}
                  </div>
                </div>
                <span className="text-gray-300 text-lg">›</span>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
