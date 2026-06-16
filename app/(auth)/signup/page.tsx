'use client'
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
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
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <p className="text-2xl mb-2">📧</p>
        <h2 className="text-lg font-semibold mb-1">이메일을 확인해주세요</h2>
        <p className="text-sm text-gray-500">{email}으로 확인 메일을 보냈습니다</p>
        <Link href="/login" className="mt-6 text-indigo-600 text-sm font-medium">로그인 화면으로</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-gray-50">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-indigo-600 text-center mb-1">오늘연락 AI</h1>
        <p className="text-sm text-gray-500 text-center mb-8">무료로 시작하기</p>
        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <Input label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          <Input label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="8자 이상" minLength={8} />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? '처리 중...' : '회원가입'}
          </Button>
        </form>
        <p className="text-center text-sm text-gray-500 mt-6">
          이미 계정이 있으신가요?{' '}
          <Link href="/login" className="text-indigo-600 font-medium">로그인</Link>
        </p>
      </div>
    </div>
  )
}
