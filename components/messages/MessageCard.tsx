'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

interface MessageCardProps {
  messageId?: string
  messageText: string
  isMarketingRisk?: boolean
  riskNotice?: string
  taskId: string
  onDone: () => void
}

export function MessageCard({ messageId, messageText, isMarketingRisk, riskNotice, taskId, onDone }: MessageCardProps) {
  const [copied, setCopied] = useState(false)
  const [done, setDone] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(messageText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ text: messageText })
    } else {
      await handleCopy()
    }
  }

  async function handleDone() {
    try {
      const res = await fetch('/api/messages/done', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_id: messageId, task_id: taskId, send_method: 'copy' }),
      })
      if (!res.ok) {
        console.error('발송 완료 처리 실패')
        return
      }
    } catch {
      console.error('네트워크 오류')
      return
    }
    setDone(true)
    onDone()
  }

  return (
    <div className="flex flex-col gap-3">
      {isMarketingRisk && riskNotice && (
        <Card className="bg-yellow-50 border border-yellow-200">
          <p className="text-xs text-yellow-700">⚠️ {riskNotice}</p>
        </Card>
      )}

      <Card className="bg-white border border-gray-100">
        <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{messageText}</p>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={handleCopy} variant={copied ? 'secondary' : 'primary'}>
          {copied ? '✓ 복사됨' : '📋 복사'}
        </Button>
        <Button onClick={handleShare} variant="secondary">공유하기</Button>
      </div>

      {!done ? (
        <Button onClick={handleDone} variant="ghost" fullWidth>
          ✓ 발송 완료
        </Button>
      ) : (
        <p className="text-center text-sm text-green-600 font-medium">✓ 완료 처리되었습니다</p>
      )}
    </div>
  )
}
