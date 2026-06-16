import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function getCurrentShop() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }

  const { data: shop } = await supabase
    .from('shops')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!shop) return { supabase, response: NextResponse.json({ error: '매장 없음' }, { status: 400 }) }

  return { supabase, shop }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const context = await getCurrentShop()
  if ('response' in context) return context.response

  const { supabase, shop } = context
  const [{ data: customer, error: customerError }, { data: appointments, error: appointmentsError }] =
    await Promise.all([
      supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .eq('shop_id', shop.id)
        .is('deleted_at', null)
        .maybeSingle(),
      supabase
        .from('appointments')
        .select('*')
        .eq('customer_id', id)
        .eq('shop_id', shop.id)
        .order('appointment_at', { ascending: false }),
    ])

  if (customerError || appointmentsError) {
    return NextResponse.json({ error: '고객 조회 실패' }, { status: 500 })
  }
  if (!customer) return NextResponse.json({ error: '고객 없음' }, { status: 404 })

  return NextResponse.json({ customer, appointments: appointments ?? [] })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const context = await getCurrentShop()
  if ('response' in context) return context.response

  const { data: updated, error } = await context.supabase
    .from('customers')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('shop_id', context.shop.id)
    .is('deleted_at', null)
    .select('id')

  if (error) return NextResponse.json({ error: '고객 삭제 실패' }, { status: 500 })
  if (!updated || updated.length === 0) {
    return NextResponse.json({ error: '고객을 찾을 수 없습니다' }, { status: 404 })
  }

  return NextResponse.json({ ok: true })
}
