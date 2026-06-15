import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { message_id, task_id, send_method } = await request.json()
  if (!task_id) return NextResponse.json({ error: 'task_id가 필요합니다' }, { status: 400 })

  const { data: shop } = await supabase.from('shops').select('id').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  if (message_id) {
    await supabase.from('send_logs').insert({
      generated_message_id: message_id,
      send_method: send_method || 'copy',
      status: 'done',
    })
  }

  const { data: updated } = await supabase
    .from('contact_tasks')
    .update({ status: 'done', completed_at: new Date().toISOString() })
    .eq('id', task_id)
    .eq('shop_id', shop.id)
    .select('id')

  if (!updated || updated.length === 0) {
    return NextResponse.json({ error: '태스크를 찾을 수 없습니다' }, { status: 404 })
  }

  return NextResponse.json({ ok: true })
}
