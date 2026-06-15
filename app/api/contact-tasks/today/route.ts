import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('id').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ tasks: [], summary: null })

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`

  const { data: tasks } = await supabase
    .from('contact_tasks')
    .select(`*, customers(id, name, phone_masked, tags), appointments(service_name, appointment_at)`)
    .eq('shop_id', shop.id)
    .eq('due_date', todayStr)
    .eq('status', 'pending')
    .order('priority_score', { ascending: false })

  const summary = {
    total: tasks?.length ?? 0,
    reservation_reminder: tasks?.filter(t => t.task_type === 'reservation_reminder').length ?? 0,
    thank_you: tasks?.filter(t => t.task_type === 'thank_you').length ?? 0,
    review_request: tasks?.filter(t => t.task_type === 'review_request').length ?? 0,
    revisit: tasks?.filter(t => t.task_type === 'revisit').length ?? 0,
    dormant: tasks?.filter(t => t.task_type === 'dormant').length ?? 0,
  }

  return NextResponse.json({ tasks: tasks ?? [], summary, date: todayStr })
}
