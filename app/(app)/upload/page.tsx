'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { ImageUploader } from '@/components/capture/ImageUploader'

const SOURCE_TYPES = [
  { value: 'naver', label: '네이버 예약' },
  { value: 'kakao', label: '카톡 예약' },
  { value: 'ledger', label: '장부 사진' },
  { value: 'etc', label: '기타' },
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
    <div className="min-h-screen bg-gray-50">
      <Header title="캡처 업로드" back />
      <div className="px-4 py-6 flex flex-col gap-5">
        <Card>
          <p className="text-sm font-medium text-gray-700 mb-3">캡처 유형</p>
          <div className="grid grid-cols-2 gap-2">
            {SOURCE_TYPES.map(({ value, label }) => (
              <button key={value} type="button" onClick={() => setSourceType(value)}
                className={`py-2 rounded-xl text-sm font-medium border transition ${sourceType === value ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}>
                {label}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <ImageUploader onUpload={handleUpload} loading={loading} />
        </Card>

        {error && (
          <Card className="bg-red-50 border border-red-200">
            <p className="text-sm text-red-600">{error}</p>
          </Card>
        )}

        <div className="text-xs text-gray-400 text-center">
          원본 캡처는 24시간 후 자동으로 삭제됩니다
        </div>
      </div>
    </div>
  )
}
