'use client'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'

interface ImageUploaderProps {
  onUpload: (file: File) => void
  loading?: boolean
}

export function ImageUploader({ onUpload, loading }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  function handleFile(file: File) {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)
    onUpload(file)
  }

  return (
    <div className="flex flex-col gap-4">
      <input ref={inputRef} type="file" accept="image/*"
        className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />

      {preview ? (
        <div className="relative">
          <Image
            src={preview}
            alt="캡처 미리보기"
            width={640}
            height={360}
            unoptimized
            className="w-full rounded-2xl object-contain max-h-64 border border-gray-200"
          />
          {loading && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-2xl">
              <p className="text-sm text-indigo-600 font-medium animate-pulse">AI가 읽는 중...</p>
            </div>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          className="w-full h-48 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center gap-2 bg-white active:bg-gray-50">
          <span className="text-4xl">📷</span>
          <span className="text-sm text-gray-500">사진을 선택해주세요</span>
          <span className="text-xs text-gray-400">네이버 예약 · 카톡 · 장부 사진</span>
        </button>
      )}

      {preview && !loading && (
        <Button variant="ghost" onClick={() => { setPreview(null); if (inputRef.current) inputRef.current.value = '' }}>
          다른 사진 선택
        </Button>
      )}
    </div>
  )
}
