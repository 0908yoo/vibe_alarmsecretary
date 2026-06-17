'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icons'
import type { Shop } from '@/types'

const SHOP_TYPES = [
  { value: 'nail', label: '네일샵' },
  { value: 'hair', label: '미용실' },
  { value: 'skin', label: '피부관리실' },
  { value: 'pt', label: 'PT/필라테스' },
  { value: 'etc', label: '기타' },
]

export default function SettingsPage() {
  const [shop, setShop] = useState<Partial<Shop>>({
    name: '', shop_type: 'nail', owner_name: null,
    default_tone: '친절하고 자연스럽게', default_revisit_days: 28,
    signature: null, banned_words: null,
  })
  const [bannedInput, setBannedInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
      if (data) { setShop(data); setBannedInput((data.banned_words ?? []).join(', ')) }
    }
    load()
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const payload = {
        ...shop,
        user_id: user.id,
        banned_words: bannedInput.split(',').map(w => w.trim()).filter(Boolean),
      }

      if (shop.id) {
        const { error: updateError } = await supabase.from('shops').update(payload).eq('id', shop.id)
        if (updateError) throw updateError
      } else {
        const { data, error: insertError } = await supabase.from('shops').insert(payload).select().single()
        if (insertError) throw insertError
        if (data) setShop(data)
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      setError('저장에 실패했습니다. 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8f6]">
      <Header title="매장 설정" />
      <form onSubmit={handleSave} className="flex flex-col gap-5 px-4 py-6">
        <section>
          <p className="text-xs font-bold text-teal-800">문구 품질의 기준</p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight text-slate-950">매장 말투를 알려주세요</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">이 정보가 예약 안내, 후기 요청, 재방문 문구의 기본 톤이 됩니다.</p>
        </section>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Icon name="settings" className="h-5 w-5 text-teal-800" />
            <h3 className="text-sm font-extrabold text-slate-800">매장 기본 정보</h3>
          </div>

          <Input label="매장명 *" value={shop.name || ''} onChange={e => setShop(p => ({ ...p, name: e.target.value }))} required placeholder="오늘네일" />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">업종 *</label>
            <div className="grid grid-cols-2 gap-2">
              {SHOP_TYPES.map(({ value, label }) => (
                <button key={value} type="button"
                  onClick={() => setShop(p => ({ ...p, shop_type: value as Shop['shop_type'] }))}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-bold transition ${shop.shop_type === value ? 'border-teal-800 bg-teal-800 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Input label="원장님 이름" value={shop.owner_name || ''} onChange={e => setShop(p => ({ ...p, owner_name: e.target.value }))} placeholder="김원장" />
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Icon name="message" className="h-5 w-5 text-teal-800" />
            <h3 className="text-sm font-extrabold text-slate-800">문구 스타일</h3>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">기본 말투 *</label>
            <div className="flex flex-col gap-2">
              {['친절하고 자연스럽게', '담백하고 간결하게', '정중하고 격식있게'].map(tone => (
                <button key={tone} type="button"
                  onClick={() => setShop(p => ({ ...p, default_tone: tone }))}
                  className={`min-h-11 rounded-lg border px-4 text-left text-sm font-bold transition ${shop.default_tone === tone ? 'border-teal-800 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-600'}`}>
                  {tone}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">기본 재방문 주기 (일)</label>
            <input type="number" min={7} max={365}
              value={shop.default_revisit_days || 28}
              onChange={e => setShop(p => ({ ...p, default_revisit_days: Number(e.target.value) }))}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-200" />
          </div>

          <Input label="서명 문구" value={shop.signature || ''} onChange={e => setShop(p => ({ ...p, signature: e.target.value }))} placeholder="오늘네일 김원장 드림" />

          <Input label="피해야 할 표현 (쉼표 구분)" value={bannedInput} onChange={e => setBannedInput(e.target.value)} placeholder="최고, 완벽, 무조건, 100%" />
        </Card>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
        <Button type="submit" disabled={loading} fullWidth size="lg">
          {saved ? '저장되었습니다' : loading ? '저장 중...' : '저장하기'}
        </Button>
      </form>
    </div>
  )
}
