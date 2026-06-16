'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/')
  }

  async function handleGoogle() {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-gray-50">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-indigo-600 text-center mb-1">오늘연락 AI</h1>
        <p className="text-sm text-gray-500 text-center mb-8">원장님 알림비서</p>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <Input label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          <Input label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="비밀번호" />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? '로그인 중...' : '로그인'}
          </Button>
        </form>

        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-400">또는</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <Button variant="secondary" fullWidth onClick={handleGoogle}>
          Google로 계속하기
        </Button>

        <p className="text-center text-sm text-gray-500 mt-6">
          계정이 없으신가요?{' '}
          <Link href="/signup" className="text-indigo-600 font-medium">회원가입</Link>
        </p>
      </div>
    </div>
  )
}
