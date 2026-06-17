'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icons'
import type { ContactTask, TodayTaskSummary } from '@/types'

const taskMeta = {
  reservation_reminder: {
    label: '예약 안내',
    short: '노쇼 예방',
    description: '내일/오늘 예약 고객에게 방문 안내를 보냅니다',
    className: 'border-sky-100 bg-sky-50 text-sky-900',
    badge: 'blue',
    icon: 'calendar',
  },
  thank_you: {
    label: '방문 감사',
    short: '관계 유지',
    description: '방문 직후 감사 인사로 다음 방문의 온도를 높입니다',
    className: 'border-emerald-100 bg-emerald-50 text-emerald-900',
    badge: 'green',
    icon: 'message',
  },
  review_request: {
    label: '후기 요청',
    short: '리뷰 확보',
    description: '기억이 생생할 때 자연스럽게 후기를 요청합니다',
    className: 'border-amber-100 bg-amber-50 text-amber-900',
    badge: 'yellow',
    icon: 'review',
  },
  revisit: {
    label: '재방문 연락',
    short: '매출 회수',
    description: '방문 주기가 된 고객에게 부담 없는 연락을 준비합니다',
    className: 'border-orange-100 bg-orange-50 text-orange-900',
    badge: 'orange',
    icon: 'spark',
  },
  dormant: {
    label: '휴면 고객',
    short: '이탈 방지',
    description: '오래 방문하지 않은 고객에게 다시 연락할 계기를 만듭니다',
    className: 'border-slate-200 bg-slate-50 text-slate-800',
    badge: 'gray',
    icon: 'customers',
  },
} as const

const taskTypes = ['reservation_reminder', 'thank_you', 'review_request', 'revisit', 'dormant'] as const

function LoadingState() {
  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header />
      <div className="space-y-4 px-4 py-5">
        <div className="h-28 animate-pulse rounded-lg bg-white" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-24 animate-pulse rounded-lg bg-white" />
          <div className="h-24 animate-pulse rounded-lg bg-white" />
        </div>
        <div className="h-20 animate-pulse rounded-lg bg-white" />
      </div>
    </div>
  )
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

  if (loading) return <LoadingState />

  if (fetchError) return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header />
      <div className="px-4 py-12">
        <Card className="border-red-100 bg-red-50 text-center">
          <Icon name="alert" className="mx-auto mb-3 h-8 w-8 text-red-600" />
          <p className="text-sm font-bold text-red-700">데이터를 불러오지 못했습니다</p>
          <p className="mt-1 text-xs text-red-600">잠시 후 다시 시도해주세요.</p>
          <button onClick={() => window.location.reload()} className="mt-4 min-h-10 rounded-lg bg-red-600 px-4 text-sm font-bold text-white">
            다시 시도
          </button>
        </Card>
      </div>
    </div>
  )

  if (noShop) return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header />
      <div className="px-4 py-6">
        <div className="rounded-lg bg-teal-900 px-5 py-6 text-white">
          <p className="text-xs font-bold text-teal-100">처음 설정</p>
          <h2 className="mt-2 text-2xl font-extrabold leading-tight">매장 말투를 먼저 알려주세요</h2>
          <p className="mt-2 text-sm leading-6 text-teal-50">
            매장명, 업종, 기본 말투만 입력하면 캡처에서 읽은 예약을 연락 태스크로 바꿉니다.
          </p>
          <Link href="/settings" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-4 text-sm font-bold text-teal-900">
            매장 등록하기
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            ['1분', '매장 설정'],
            ['10초', '캡처 분석'],
            ['4분', '오늘 연락 완료'],
          ].map(([value, label]) => (
            <div key={label} className="rounded-lg border border-slate-200 bg-white p-3 text-center">
              <p className="text-lg font-extrabold text-slate-950">{value}</p>
              <p className="mt-1 text-[11px] font-semibold text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const total = summary?.total ?? 0
  const estimatedMinutes = Math.max(1, Math.ceil(total * 0.7))

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header />
      <div className="px-4 py-5">
        <section className="rounded-lg bg-teal-900 px-5 py-5 text-white shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-teal-100">{today}</p>
              <h2 className="mt-2 text-2xl font-extrabold leading-tight">
                오늘 매출 회수판
              </h2>
              <p className="mt-2 text-sm text-teal-50">
                지금 보낼 연락 {total}건을 우선순위대로 정리했어요.
              </p>
            </div>
            <div className="rounded-lg bg-white/10 px-3 py-2 text-right">
              <p className="text-[11px] font-semibold text-teal-100">예상 소요</p>
              <p className="text-lg font-extrabold">{estimatedMinutes}분</p>
            </div>
          </div>
        </section>

        {total === 0 ? (
          <div className="mt-5 space-y-4">
            <Card className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Icon name="check" className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">오늘 연락함이 비었습니다</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                새 예약 캡처를 올리면 예약 안내, 후기 요청, 재방문 연락을 자동으로 만들어드릴게요.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Link href="/upload" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-teal-800 px-3 text-sm font-bold text-white">
                  캡처 올리기
                </Link>
                <Link href="/customers/new" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-teal-200 bg-white px-3 text-sm font-bold text-teal-800">
                  직접 추가
                </Link>
              </div>
            </Card>

            <div className="rounded-lg border border-dashed border-slate-300 bg-white/70 p-4">
              <p className="text-sm font-bold text-slate-800">샘플로 보면 이렇게 채워집니다</p>
              <div className="mt-3 space-y-2">
                {taskTypes.slice(0, 3).map(type => {
                  const meta = taskMeta[type]
                  return (
                    <div key={type} className={`flex items-center justify-between rounded-lg border px-3 py-2 ${meta.className}`}>
                      <span className="text-sm font-bold">{meta.label}</span>
                      <span className="text-xs font-semibold">{meta.short}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {taskTypes.map(type => {
                const count = summary?.[type] ?? 0
                if (!count) return null
                const meta = taskMeta[type]
                return (
                  <div key={type} className={`rounded-lg border p-3 ${meta.className}`}>
                    <div className="mb-3 flex items-center justify-between">
                      <Icon name={meta.icon} className="h-5 w-5" />
                      <span className="text-xs font-bold">{meta.short}</span>
                    </div>
                    <p className="text-sm font-extrabold">{meta.label}</p>
                    <p className="mt-1 text-2xl font-extrabold">{count}명</p>
                    <p className="mt-2 text-xs leading-5 opacity-80">{meta.description}</p>
                  </div>
                )
              })}
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-800">지금 보낼 목록</h3>
                <span className="text-xs font-semibold text-slate-500">높은 우선순위부터</span>
              </div>

              <div className="space-y-3">
                {tasks.map(task => {
                  const meta = taskMeta[task.task_type]
                  return (
                    <Link key={task.id} href={`/messages/${task.id}`} className="block">
                      <Card className="transition hover:border-teal-200 hover:bg-teal-50/30">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                              <Badge label={meta.label} color={meta.badge} />
                              <span className="text-xs font-semibold text-slate-500">우선순위 {task.priority_score}</span>
                            </div>
                            <p className="truncate text-base font-extrabold text-slate-900">{task.customers?.name}님</p>
                            <p className="mt-1 text-sm text-slate-600">
                              {task.appointments?.service_name || '서비스 미입력'}
                              {task.appointments?.appointment_at ? ` · ${task.appointments.appointment_at.split('T')[0]}` : ''}
                            </p>
                            <p className="mt-2 text-xs font-medium text-slate-500">{meta.description}</p>
                          </div>
                          <span className="shrink-0 rounded-lg bg-teal-800 px-3 py-2 text-xs font-bold text-white">문구 만들기</span>
                        </div>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
