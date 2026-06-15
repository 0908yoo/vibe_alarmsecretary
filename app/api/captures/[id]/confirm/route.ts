import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateContactTasks, maskPhone } from '@/lib/tasks'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const body = await request.json()
  const { customer_name, phone, appointment_date, appointment_time, service_name, memo, visit_completed } = body

  if (!customer_name || !appointment_date || !service_name) {
    return NextResponse.json({ error: '고객명, 예약일, 서비스명은 필수입니다' }, { status: 400 })
  }

  // 기존 고객 찾기 또는 새로 생성
  let customerId: string
  const { data: existing } = await supabase
    .from('customers')
    .select('id')
    .eq('shop_id', shop.id)
    .eq('name', customer_name)
    .is('deleted_at', null)
    .maybeSingle()

  if (existing) {
    customerId = existing.id
  } else {
    const { data: newCustomer, error: customerError } = await supabase.from('customers').insert({
      shop_id: shop.id,
      name: customer_name,
      phone_masked: phone ? maskPhone(phone) : null,
      tags: ['신규'],
      consent_status: 'unknown',
      memo: memo || null,
    }).select().single()
    if (customerError || !newCustomer) return NextResponse.json({ error: '고객 생성 실패' }, { status: 500 })
    customerId = newCustomer.id
  }

  // 예약 생성
  const appointmentAt = appointment_time
    ? `${appointment_date}T${appointment_time}:00`
    : `${appointment_date}T09:00:00`

  const { data: appointment, error: appointmentError } = await supabase.from('appointments').insert({
    shop_id: shop.id,
    customer_id: customerId,
    service_name,
    appointment_at: appointmentAt,
    visit_completed: visit_completed || false,
    source_type: 'capture',
    memo: memo || null,
  }).select().single()

  if (appointmentError || !appointment) return NextResponse.json({ error: '예약 생성 실패' }, { status: 500 })

  // 연락 태스크 자동 생성
  const taskInputs = generateContactTasks({
    appointmentDate: appointment_date,
    visitCompleted: visit_completed || false,
    revisitDays: shop.default_revisit_days,
    customerId,
    shopId: shop.id,
    appointmentId: appointment.id,
  })

  if (taskInputs.length > 0) {
    await supabase.from('contact_tasks').insert(taskInputs)
  }

  // extraction_items confirmed 업데이트
  await supabase.from('extraction_items').update({ confirmed: true }).eq('capture_upload_id', id)

  return NextResponse.json({
    customer_id: customerId,
    appointment_id: appointment.id,
    created_tasks: taskInputs.length,
  })
}
