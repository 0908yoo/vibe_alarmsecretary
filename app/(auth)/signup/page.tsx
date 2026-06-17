'use client'
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AuthPreview } from '@/components/marketing/AuthPreview'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icons'
import { Input } from '@/components/ui/Input'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    setDone(true)
  }

  if (done) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#e8f0ed] px-6 text-center">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
            <Icon name="check" className="h-6 w-6" />
          </div>
          <h2 className="mb-1 text-lg font-extrabold text-slate-900">이메일을 확인해주세요</h2>
          <p className="text-sm leading-6 text-slate-600">{email}으로 확인 메일을 보냈습니다</p>
          <Link href="/login" className="mt-6 inline-flex min-h-10 items-center text-sm font-bold text-teal-800">로그인 화면으로</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#e8f0ed] px-5 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center">
        <div className="mb-6 text-center">
          <h1 className="text-lg font-extrabold text-teal-800">오늘연락 AI</h1>
          <p className="text-xs font-semibold text-slate-500">무료로 시작하기</p>
        </div>

        <AuthPreview />

        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <Input label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          <Input label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="8자 이상" minLength={8} />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{error}</p>}
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? '처리 중...' : '회원가입'}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          이미 계정이 있으신가요?{' '}
          <Link href="/login" className="font-bold text-teal-800">로그인</Link>
        </p>
      </div>
    </div>
  )
}
