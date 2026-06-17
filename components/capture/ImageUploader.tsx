'use client'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icons'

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
            className="max-h-64 w-full rounded-lg border border-slate-200 object-contain"
          />
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/85">
              <div className="text-center">
                <Icon name="spark" className="mx-auto mb-2 h-6 w-6 animate-pulse text-teal-800" />
                <p className="text-sm font-bold text-teal-800">AI가 고객과 일정을 읽는 중...</p>
                <p className="mt-1 text-xs text-slate-500">보통 10초 안에 끝납니다</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          className="flex h-52 w-full flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-teal-200 bg-teal-50/50 px-5 text-center active:bg-teal-50">
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-teal-800 shadow-sm">
            <Icon name="camera" className="h-6 w-6" />
          </span>
          <span className="text-base font-extrabold text-slate-900">예약 캡처를 올려주세요</span>
          <span className="text-sm leading-6 text-slate-600">네이버 예약, 카톡 예약, 장부 사진에서 고객명과 일정을 추출합니다</span>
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
