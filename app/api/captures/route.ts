import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractFromImage } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('id').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 정보가 없습니다. 설정에서 매장을 등록해주세요.' }, { status: 400 })

  const formData = await request.formData()
  const file = formData.get('image') as File | null
  if (!file) return NextResponse.json({ error: '이미지 파일이 없습니다' }, { status: 400 })

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: '파일 크기는 5MB 이하여야 합니다' }, { status: 400 })
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: '지원하지 않는 파일 형식입니다' }, { status: 400 })
  }

  // Supabase Storage 업로드
  const ext = file.name.split('.').pop() || 'jpg'
  const fileName = `${shop.id}/${Date.now()}.${ext}`
  const { data: uploaded, error: uploadError } = await supabase.storage
    .from('captures')
    .upload(fileName, file, { contentType: file.type })

  if (uploadError) return NextResponse.json({ error: '파일 업로드 실패' }, { status: 500 })

  // DB에 업로드 기록 (24시간 후 삭제 예약)
  const deleteAfter = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  const { data: capture, error: captureError } = await supabase.from('capture_uploads').insert({
    shop_id: shop.id,
    image_url: uploaded.path,
    source_type: formData.get('source_type') as string || 'etc',
    status: 'processing',
    delete_after: deleteAfter,
  }).select().single()

  if (captureError || !capture) return NextResponse.json({ error: 'DB 저장 실패' }, { status: 500 })

  // Gemini Vision OCR
  try {
    const arrayBuffer = await file.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    const ocrResult = await extractFromImage(base64, file.type)

    const firstItem = ocrResult.items[0] ?? {}
    const { data: extraction } = await supabase.from('extraction_items').insert({
      capture_upload_id: capture.id,
      extracted_json: firstItem,
      confidence_json: firstItem.confidence ?? {},
      needs_review: firstItem.needs_review ?? true,
    }).select().single()

    await supabase.from('capture_uploads').update({ status: 'completed' }).eq('id', capture.id)

    return NextResponse.json({
      capture_id: capture.id,
      extraction_id: extraction?.id,
      items: ocrResult.items,
    })
  } catch (err) {
    await supabase.from('capture_uploads').update({ status: 'failed' }).eq('id', capture.id)
    return NextResponse.json({ error: 'AI 분석에 실패했습니다. 수동으로 입력해주세요.', capture_id: capture.id }, { status: 500 })
  }
}
