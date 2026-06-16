'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Header } from '@/components/layout/Header'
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
    <div className="min-h-screen bg-gray-50">
      <Header title="매장 설정" />
      <form onSubmit={handleSave} className="px-4 py-6 flex flex-col gap-5">
        <Input label="매장명 *" value={shop.name || ''} onChange={e => setShop(p => ({ ...p, name: e.target.value }))} required placeholder="오늘네일" />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">업종 *</label>
          <div className="grid grid-cols-3 gap-2">
            {SHOP_TYPES.map(({ value, label }) => (
              <button key={value} type="button"
                onClick={() => setShop(p => ({ ...p, shop_type: value as Shop['shop_type'] }))}
                className={`py-2 rounded-xl text-sm font-medium border transition ${shop.shop_type === value ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <Input label="원장님 이름" value={shop.owner_name || ''} onChange={e => setShop(p => ({ ...p, owner_name: e.target.value }))} placeholder="김원장" />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">기본 말투 *</label>
          <div className="flex flex-col gap-2">
            {['친절하고 자연스럽게', '담백하고 간결하게', '정중하고 격식있게'].map(tone => (
              <button key={tone} type="button"
                onClick={() => setShop(p => ({ ...p, default_tone: tone }))}
                className={`py-2.5 px-4 rounded-xl text-sm text-left border transition ${shop.default_tone === tone ? 'bg-indigo-50 text-indigo-700 border-indigo-300' : 'bg-white text-gray-600 border-gray-200'}`}>
                {tone}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">기본 재방문 주기 (일)</label>
          <input type="number" min={7} max={365}
            value={shop.default_revisit_days || 28}
            onChange={e => setShop(p => ({ ...p, default_revisit_days: Number(e.target.value) }))}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>

        <Input label="서명 문구" value={shop.signature || ''} onChange={e => setShop(p => ({ ...p, signature: e.target.value }))} placeholder="오늘네일 김원장 드림" />

        <Input label="피해야 할 표현 (쉼표 구분)" value={bannedInput} onChange={e => setBannedInput(e.target.value)} placeholder="최고, 완벽, 무조건, 100%" />

        {error && <p className="text-sm text-red-500">{error}</p>}
        <Button type="submit" disabled={loading} fullWidth size="lg">
          {saved ? '✓ 저장되었습니다' : loading ? '저장 중...' : '저장하기'}
        </Button>
      </form>
    </div>
  )
}
