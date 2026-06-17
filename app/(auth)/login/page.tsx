'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AuthPreview } from '@/components/marketing/AuthPreview'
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
    <div className="min-h-screen bg-[#e8f0ed] px-5 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center">
        <div className="mb-6 text-center">
          <h1 className="text-lg font-extrabold text-teal-800">오늘연락 AI</h1>
          <p className="text-xs font-semibold text-slate-500">원장님 알림비서</p>
        </div>

        <AuthPreview />

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <Input label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          <Input label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="비밀번호" />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{error}</p>}
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? '로그인 중...' : '로그인'}
          </Button>
        </form>

        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium text-slate-400">또는</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <Button variant="outline" fullWidth onClick={handleGoogle}>
          Google로 계속하기
        </Button>

        <p className="mt-6 text-center text-sm text-slate-600">
          계정이 없으신가요?{' '}
          <Link href="/signup" className="font-bold text-teal-800">회원가입</Link>
        </p>
      </div>
    </div>
  )
}
