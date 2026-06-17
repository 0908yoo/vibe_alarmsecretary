import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateContactTasks, maskPhone } from '@/lib/tasks'

interface ConfirmItem {
  customer_name: string
  phone?: string
  appointment_date: string
  appointment_time?: string
  service_name: string
  memo?: string
  visit_completed?: boolean
}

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
  const items: ConfirmItem[] = Array.isArray(body.items) ? body.items : [body]

  if (items.length === 0) {
    return NextResponse.json({ error: '저장할 고객 정보가 없습니다' }, { status: 400 })
  }

  const invalid = items.find(item => !item.customer_name || !item.appointment_date || !item.service_name)
  if (invalid) {
    return NextResponse.json({ error: '고객명, 예약일, 서비스명은 필수입니다' }, { status: 400 })
  }

  const results: Array<{ customer_id: string; appointment_id: string; created_tasks: number }> = []
  let createdTaskCount = 0

  for (const item of items) {
    const { customer_name, phone, appointment_date, appointment_time, service_name, memo, visit_completed } = item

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
      const { error: taskError } = await supabase.from('contact_tasks').insert(taskInputs)
      if (taskError) return NextResponse.json({ error: '연락 태스크 생성 실패' }, { status: 500 })
    }

    createdTaskCount += taskInputs.length
    results.push({
      customer_id: customerId,
      appointment_id: appointment.id,
      created_tasks: taskInputs.length,
    })
  }

  // extraction_items confirmed 업데이트
  await supabase.from('extraction_items').update({ confirmed: true }).eq('capture_upload_id', id)

  return NextResponse.json({
    customer_id: results[0]?.customer_id,
    appointment_id: results[0]?.appointment_id,
    created_tasks: createdTaskCount,
    saved_count: results.length,
    results,
  })
}
