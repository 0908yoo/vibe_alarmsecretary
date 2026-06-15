import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { message_id, task_id, send_method } = await request.json()

  if (!task_id) return NextResponse.json({ error: 'task_id가 필요합니다' }, { status: 400 })

  if (message_id) {
    await supabase.from('send_logs').insert({
      generated_message_id: message_id,
      send_method: send_method || 'copy',
      status: 'done',
    })
  }

  await supabase.from('contact_tasks')
    .update({ status: 'done', completed_at: new Date().toISOString() })
    .eq('id', task_id)

  return NextResponse.json({ ok: true })
}
