'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { MessageCard } from '@/components/messages/MessageCard'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icons'
import type { ContactTask } from '@/types'

const tones = ['기본', '친근하게', '담백하게', '정중하게', '짧게']

const taskTypeLabel: Record<string, string> = {
  reservation_reminder: '예약 안내',
  thank_you: '방문 감사',
  review_request: '후기 요청',
  revisit: '재방문 연락',
  dormant: '휴면 고객 연락',
}

const taskTypeReason: Record<string, string> = {
  reservation_reminder: '예약 전 안내로 노쇼와 문의를 줄입니다',
  thank_you: '방문 직후 감사 인사가 재방문 기억을 만듭니다',
  review_request: '기억이 생생할 때 자연스럽게 후기를 요청합니다',
  revisit: '방문 주기가 된 고객에게 다시 올 이유를 알려줍니다',
  dormant: '오래 쉬고 있는 고객에게 부담 없는 계기를 만듭니다',
}

const taskTypeBadge: Record<string, 'blue' | 'green' | 'yellow' | 'orange' | 'gray'> = {
  reservation_reminder: 'blue',
  thank_you: 'green',
  review_request: 'yellow',
  revisit: 'orange',
  dormant: 'gray',
}

export default function MessagePage() {
  const { taskId } = useParams<{ taskId: string }>()
  const router = useRouter()
  const [task, setTask] = useState<ContactTask | null>(null)
  const [tone, setTone] = useState('기본')
  const [result, setResult] = useState<{
    message_text: string
    is_marketing_risk: boolean
    risk_notice: string
    message_id?: string
    short_version?: string
    formal_version?: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [taskLoading, setTaskLoading] = useState(true)
  const [generateError, setGenerateError] = useState('')

  useEffect(() => {
    let cancelled = false

    fetch(`/api/contact-tasks/${taskId}`)
      .then(r => {
        if (!r.ok) throw new Error(r.statusText)
        return r.json()
      })
      .then(data => {
        if (!cancelled) setTask(data.task ?? null)
      })
      .catch(() => {
        if (!cancelled) setTask(null)
      })
      .finally(() => {
        if (!cancelled) setTaskLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [taskId])

  async function handleGenerate() {
    setLoading(true)
    setGenerateError('')
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: taskId, tone }),
      })
      const data = await res.json()
      if (!res.ok) { setGenerateError(data.error || '생성 실패'); return }
      setResult(data)
    } catch {
      setGenerateError('문구 생성 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  if (taskLoading) return <div className="p-8 text-center text-sm font-semibold text-slate-400">불러오는 중...</div>
  if (!task) return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="메시지 생성" back />
      <div className="p-8 text-center text-sm font-semibold text-slate-400">태스크를 찾을 수 없습니다</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title={taskTypeLabel[task.task_type] || '메시지 생성'} back />
      <div className="flex flex-col gap-5 px-4 py-6">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-3">
            <Badge label={taskTypeLabel[task.task_type] || '메시지'} color={taskTypeBadge[task.task_type] ?? 'gray'} />
            <span className="text-xs font-semibold text-slate-500">우선순위 {task.priority_score}</span>
          </div>
          <p className="text-xl font-extrabold text-slate-950">{task.customers?.name}님</p>
          <p className="mt-1 text-sm text-slate-600">
            {task.appointments?.service_name} · {task.appointments?.appointment_at?.split('T')[0]}
          </p>
          <div className="mt-4 rounded-lg bg-[#f4f8f6] px-3 py-2">
            <p className="text-xs font-bold leading-5 text-slate-600">{taskTypeReason[task.task_type]}</p>
          </div>
        </Card>

        <div>
          <p className="mb-2 text-sm font-extrabold text-slate-800">말투 선택</p>
          <div className="flex gap-2 flex-wrap">
            {tones.map(t => (
              <button key={t} onClick={() => setTone(t)}
                className={`min-h-9 rounded-lg border px-3 text-sm font-bold transition ${
                  tone === t ? 'border-teal-800 bg-teal-800 text-white' : 'border-slate-200 bg-white text-slate-600'
                }`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {generateError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{generateError}</p>}

        {!result ? (
          <Button onClick={handleGenerate} disabled={loading} fullWidth size="lg">
            <Icon name="spark" className="h-5 w-5" />
            {loading ? 'AI가 문구 작성 중...' : '문구 만들기'}
          </Button>
        ) : (
          <>
            <MessageCard
              messageId={result.message_id}
              messageText={result.message_text}
              shortVersion={result.short_version}
              formalVersion={result.formal_version}
              isMarketingRisk={result.is_marketing_risk}
              riskNotice={result.risk_notice}
              taskId={taskId}
              onDone={() => router.push('/')}
            />
            <Button variant="ghost" fullWidth onClick={() => { setResult(null); handleGenerate() }}>
              다시 생성
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
