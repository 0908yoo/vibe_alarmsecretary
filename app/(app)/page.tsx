'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import type { ContactTask, TodayTaskSummary } from '@/types'

const taskTypeLabel: Record<string, string> = {
  reservation_reminder: '예약 안내',
  thank_you: '방문 감사',
  review_request: '후기 요청',
  revisit: '재방문 연락',
  dormant: '휴면 고객',
}

const taskTypeColor: Record<string, string> = {
  reservation_reminder: 'bg-indigo-50 border-indigo-200',
  thank_you: 'bg-green-50 border-green-200',
  review_request: 'bg-yellow-50 border-yellow-200',
  revisit: 'bg-purple-50 border-purple-200',
  dormant: 'bg-gray-50 border-gray-200',
}

export default function HomePage() {
  const [tasks, setTasks] = useState<ContactTask[]>([])
  const [summary, setSummary] = useState<TodayTaskSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [noShop, setNoShop] = useState(false)
  const [fetchError, setFetchError] = useState(false)

  useEffect(() => {
    fetch('/api/contact-tasks/today')
      .then(r => {
        if (!r.ok) throw new Error(r.statusText)
        return r.json()
      })
      .then(data => {
        if (data.summary === null) setNoShop(true)
        setTasks(data.tasks ?? [])
        setSummary(data.summary)
      })
      .catch(() => setFetchError(true))
      .finally(() => setLoading(false))
  }, [])

  const today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400 text-sm">불러오는 중...</p>
    </div>
  )

  if (fetchError) return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="px-4 py-16 text-center">
        <p className="text-gray-500 text-sm">데이터를 불러오는 중 오류가 발생했습니다</p>
        <button onClick={() => window.location.reload()} className="mt-3 text-indigo-600 text-sm font-medium">다시 시도</button>
      </div>
    </div>
  )

  if (noShop) return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="px-4 py-16 text-center">
        <p className="text-4xl mb-3">🏪</p>
        <h2 className="text-lg font-semibold text-gray-800 mb-2">매장을 먼저 등록해주세요</h2>
        <p className="text-sm text-gray-500 mb-6">설정에서 매장 정보를 입력하면 시작할 수 있습니다</p>
        <Link href="/settings" className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium text-sm">매장 등록하기</Link>
      </div>
    </div>
  )

  const taskTypes = ['reservation_reminder', 'thank_you', 'review_request', 'revisit', 'dormant']

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="px-4 py-5">
        <p className="text-xs text-gray-400 mb-1">{today}</p>
        <h2 className="text-xl font-bold text-gray-900">
          오늘 연락할 고객{' '}
          <span className="text-indigo-600">{summary?.total ?? 0}명</span>
        </h2>

        {summary?.total === 0 ? (
          <div className="mt-10 text-center">
            <p className="text-4xl mb-3">✅</p>
            <p className="text-gray-500 text-sm">오늘 연락할 고객이 없습니다</p>
            <Link href="/upload" className="mt-4 inline-block text-indigo-600 text-sm font-medium">
              예약 캡처 올리기 →
            </Link>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {taskTypes.map(type => {
              const count = summary?.[type as keyof TodayTaskSummary] as number ?? 0
              if (!count) return null
              return (
                <Card key={type} className={`border flex items-center justify-between ${taskTypeColor[type]}`}>
                  <div>
                    <p className="font-semibold text-gray-800">{taskTypeLabel[type]}</p>
                    <p className="text-sm text-gray-500">{count}명</p>
                  </div>
                  <span className="text-gray-400 text-lg">›</span>
                </Card>
              )
            })}

            <div className="mt-4 flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-gray-600">전체 목록</h3>
              {tasks.map(task => (
                <Link key={task.id} href={`/messages/${task.id}`}>
                  <Card className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-800">{task.customers?.name}</p>
                      <p className="text-xs text-gray-400">{taskTypeLabel[task.task_type]} · {task.appointments?.service_name}</p>
                    </div>
                    <span className="text-indigo-600 text-sm font-medium">문구 만들기 →</span>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
