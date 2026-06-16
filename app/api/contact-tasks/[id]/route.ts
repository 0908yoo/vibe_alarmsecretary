import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase
    .from('shops')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const { data: task, error } = await supabase
    .from('contact_tasks')
    .select('*, customers(id, name, phone_masked, tags), appointments(service_name, appointment_at, memo)')
    .eq('id', id)
    .eq('shop_id', shop.id)
    .maybeSingle()

  if (error) return NextResponse.json({ error: '태스크 조회 실패' }, { status: 500 })
  if (!task) return NextResponse.json({ error: '태스크 없음' }, { status: 404 })

  return NextResponse.json({ task })
}
