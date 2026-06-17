'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { ImageUploader } from '@/components/capture/ImageUploader'
import { Icon } from '@/components/ui/Icons'

const SOURCE_TYPES = [
  { value: 'naver', label: '네이버 예약', hint: '예약자명, 날짜, 시술명' },
  { value: 'kakao', label: '카톡 예약', hint: '대화 속 예약 메모' },
  { value: 'ledger', label: '장부 사진', hint: '수기/표 형태 고객 목록' },
  { value: 'etc', label: '기타', hint: '문자, 캘린더 캡처' },
]

export default function UploadPage() {
  const router = useRouter()
  const [sourceType, setSourceType] = useState('naver')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleUpload(file: File) {
    setLoading(true)
    setError('')

    const formData = new FormData()
    formData.append('image', file)
    formData.append('source_type', sourceType)

    try {
      const res = await fetch('/api/captures', { method: 'POST', body: formData })
      const data = await res.json()

      if (!res.ok) { setError(data.error || '업로드 실패'); return }

      sessionStorage.setItem('ocrItems', JSON.stringify(data.items))
      router.push(`/upload/confirm?captureId=${data.capture_id}`)
    } catch {
      setError('업로드 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="캡처 업로드" back />
      <div className="flex flex-col gap-5 px-4 py-6">
        <section>
          <p className="text-xs font-bold text-teal-800">캡처에서 연락 태스크까지</p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight text-slate-950">사진 한 장을 오늘 보낼 연락으로 바꿉니다</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">원본 캡처는 분석 후 보관 기간을 제한해 관리합니다.</p>
        </section>

        <Card>
          <div className="mb-3 flex items-center gap-2">
            <Icon name="clipboard" className="h-5 w-5 text-teal-800" />
            <p className="text-sm font-extrabold text-slate-800">캡처 유형</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SOURCE_TYPES.map(({ value, label, hint }) => (
              <button key={value} type="button" onClick={() => setSourceType(value)}
                className={`min-h-20 rounded-lg border p-3 text-left transition ${
                  sourceType === value
                    ? 'border-teal-800 bg-teal-800 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}>
                <span className="block text-sm font-extrabold">{label}</span>
                <span className={`mt-1 block text-xs leading-5 ${sourceType === value ? 'text-teal-50' : 'text-slate-500'}`}>{hint}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <ImageUploader onUpload={handleUpload} loading={loading} />
        </Card>

        {error && (
          <Card className="border-red-200 bg-red-50">
            <p className="text-sm font-semibold text-red-600">{error}</p>
          </Card>
        )}

        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-center text-xs font-semibold text-slate-500">
          원본 캡처는 24시간 후 자동으로 삭제됩니다
        </div>
      </div>
    </div>
  )
}
