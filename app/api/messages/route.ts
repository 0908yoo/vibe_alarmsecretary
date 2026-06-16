import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateMessage } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { task_id, tone } = body

  if (!task_id) return NextResponse.json({ error: 'task_id가 필요합니다' }, { status: 400 })

  const { data: shop } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const { data: task } = await supabase
    .from('contact_tasks')
    .select('*, customers(*), appointments(*)')
    .eq('id', task_id)
    .eq('shop_id', shop.id)
    .single()

  if (!task) return NextResponse.json({ error: '태스크 없음' }, { status: 404 })

  try {
    const result = await generateMessage({
      shopName: shop.name,
      shopType: shop.shop_type,
      ownerTone: shop.default_tone,
      signature: shop.signature ?? '',
      bannedWords: shop.banned_words ?? [],
      customerName: task.customers.name,
      lastVisitDate: task.appointments?.appointment_at?.split('T')[0] ?? '',
      appointmentDate: task.appointments?.appointment_at?.split('T')[0],
      serviceName: task.appointments?.service_name ?? '',
      memo: task.appointments?.memo ?? '',
      messageType: task.task_type,
      tone: tone ?? '기본',
    })

    const { data: msg, error: messageError } = await supabase.from('generated_messages').insert({
      contact_task_id: task_id,
      customer_id: task.customer_id,
      message_type: result.message_type,
      message_text: result.message_text,
      is_marketing_risk: result.is_marketing_risk,
      risk_notice: result.risk_notice || null,
      tone: result.tone,
    }).select().single()

    if (messageError) {
      return NextResponse.json({ error: '생성 문구 저장에 실패했습니다' }, { status: 500 })
    }

    return NextResponse.json({ ...result, message_id: msg?.id })
  } catch {
    return NextResponse.json({ error: 'AI 문구 생성에 실패했습니다' }, { status: 500 })
  }
}
