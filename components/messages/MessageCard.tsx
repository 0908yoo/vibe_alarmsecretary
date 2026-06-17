'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icons'

interface MessageCardProps {
  messageId?: string
  messageText: string
  shortVersion?: string
  formalVersion?: string
  isMarketingRisk?: boolean
  riskNotice?: string
  taskId: string
  onDone: () => void
}

export function MessageCard({ messageId, messageText, shortVersion, formalVersion, isMarketingRisk, riskNotice, taskId, onDone }: MessageCardProps) {
  const variants = [
    { key: 'recommended', label: '추천', text: messageText },
    ...(shortVersion ? [{ key: 'short', label: '짧게', text: shortVersion }] : []),
    ...(formalVersion ? [{ key: 'formal', label: '정중하게', text: formalVersion }] : []),
  ]
  const [selectedKey, setSelectedKey] = useState(variants[0].key)
  const [copied, setCopied] = useState(false)
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const activeText = variants.find(v => v.key === selectedKey)?.text ?? messageText

  async function handleCopy() {
    await navigator.clipboard.writeText(activeText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ text: activeText })
    } else {
      await handleCopy()
    }
  }

  async function handleDone() {
    setSubmitting(true)
    setError('')

    try {
      const res = await fetch('/api/messages/done', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_id: messageId, task_id: taskId, send_method: 'copy' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || '발송 완료 처리에 실패했습니다')
        return
      }
    } catch {
      setError('네트워크 오류가 발생했습니다')
      return
    } finally {
      setSubmitting(false)
    }
    setDone(true)
    onDone()
  }

  return (
    <div className="flex flex-col gap-4">
      {isMarketingRisk && riskNotice && (
        <Card className="border-amber-200 bg-amber-50">
          <div className="flex gap-2">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p className="text-xs font-semibold leading-5 text-amber-800">{riskNotice}</p>
          </div>
        </Card>
      )}

      {variants.length > 1 && (
        <div className="flex gap-2">
          {variants.map(variant => (
            <button
              key={variant.key}
              type="button"
              onClick={() => setSelectedKey(variant.key)}
              className={`min-h-9 rounded-lg border px-3 text-sm font-bold transition ${
                selectedKey === variant.key
                  ? 'border-teal-800 bg-teal-800 text-white'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {variant.label}
            </button>
          ))}
        </div>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <Icon name="message" className="h-4 w-4 text-teal-800" />
            고객에게 보이는 메시지
          </div>
          <Badge label="검수 후 발송" color="teal" />
        </div>
        <div className="rounded-lg bg-[#e7f0ed] p-3">
          <div className="ml-auto max-w-[92%] rounded-lg rounded-tr-sm bg-white px-4 py-3 text-sm leading-7 text-slate-800 shadow-sm">
            <p className="whitespace-pre-wrap">{activeText}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={handleCopy} variant={copied ? 'secondary' : 'primary'}>
          <Icon name={copied ? 'check' : 'copy'} className="h-4 w-4" />
          {copied ? '복사됨' : '복사'}
        </Button>
        <Button onClick={handleShare} variant="outline">
          <Icon name="share" className="h-4 w-4" />
          공유
        </Button>
      </div>

      {!done ? (
        <Button onClick={handleDone} variant="secondary" fullWidth disabled={submitting}>
          <Icon name="check" className="h-4 w-4" />
          {submitting ? '처리 중...' : '발송 완료'}
        </Button>
      ) : (
        <p className="text-center text-sm font-bold text-emerald-700">완료 처리되었습니다</p>
      )}
      {error && <p className="text-center text-xs font-semibold text-red-600">{error}</p>}
    </div>
  )
}
