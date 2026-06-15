import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { maskPhone, generateContactTasks } from '@/lib/tasks'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('id').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ customers: [] })

  const { data } = await supabase
    .from('customers')
    .select('*, appointments(service_name, appointment_at, visit_completed)')
    .eq('shop_id', shop.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  return NextResponse.json({ customers: data ?? [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const body = await request.json()
  const { name, phone, service_name, appointment_date, appointment_time, memo, visit_completed } = body

  if (!name) return NextResponse.json({ error: '고객명은 필수입니다' }, { status: 400 })

  const { data: customer, error: customerError } = await supabase.from('customers').insert({
    shop_id: shop.id,
    name,
    phone_masked: phone ? maskPhone(phone) : null,
    tags: ['신규'],
    consent_status: 'unknown',
    memo: memo || null,
  }).select().single()

  if (customerError || !customer) return NextResponse.json({ error: '고객 생성 실패' }, { status: 500 })

  if (service_name && appointment_date) {
    const appointmentAt = appointment_time
      ? `${appointment_date}T${appointment_time}:00`
      : `${appointment_date}T09:00:00`

    const { data: appt, error: apptError } = await supabase.from('appointments').insert({
      shop_id: shop.id,
      customer_id: customer.id,
      service_name,
      appointment_at: appointmentAt,
      visit_completed: visit_completed || false,
      source_type: 'manual',
      memo: memo || null,
    }).select().single()

    if (!apptError && appt) {
      const taskInputs = generateContactTasks({
        appointmentDate: appointment_date,
        visitCompleted: visit_completed || false,
        revisitDays: shop.default_revisit_days,
        customerId: customer.id,
        shopId: shop.id,
        appointmentId: appt.id,
      })
      if (taskInputs.length > 0) {
        await supabase.from('contact_tasks').insert(taskInputs)
      }
    }
  }

  return NextResponse.json({ customer_id: customer.id })
}
