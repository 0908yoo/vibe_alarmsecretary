'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { MessageCard } from '@/components/messages/MessageCard'
import type { ContactTask } from '@/types'

const tones = ['기본', '친근하게', '담백하게', '정중하게', '짧게']

const taskTypeLabel: Record<string, string> = {
  reservation_reminder: '예약 안내',
  thank_you: '방문 감사',
  review_request: '후기 요청',
  revisit: '재방문 연락',
  dormant: '휴면 고객 연락',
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

  if (taskLoading) return <div className="p-8 text-center text-gray-400">불러오는 중...</div>
  if (!task) return (
    <div className="min-h-screen bg-gray-50">
      <Header title="메시지 생성" back />
      <div className="p-8 text-center text-gray-400">태스크를 찾을 수 없습니다</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title={taskTypeLabel[task.task_type] || '메시지 생성'} back />
      <div className="px-4 py-6 flex flex-col gap-5">
        <Card>
          <p className="font-semibold text-gray-800">{task.customers?.name}님</p>
          <p className="text-sm text-gray-500">
            {task.appointments?.service_name} · {task.appointments?.appointment_at?.split('T')[0]}
          </p>
        </Card>

        <div>
          <p className="text-sm font-medium text-gray-600 mb-2">말투 선택</p>
          <div className="flex gap-2 flex-wrap">
            {tones.map(t => (
              <button key={t} onClick={() => setTone(t)}
                className={`px-3 py-1.5 rounded-full text-sm border transition ${tone === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {generateError && <p className="text-sm text-red-500">{generateError}</p>}

        {!result ? (
          <Button onClick={handleGenerate} disabled={loading} fullWidth size="lg">
            {loading ? 'AI가 문구 작성 중...' : '문구 만들기'}
          </Button>
        ) : (
          <>
            <MessageCard
              messageId={result.message_id}
              messageText={result.message_text}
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
