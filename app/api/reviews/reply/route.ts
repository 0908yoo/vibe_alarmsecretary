import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateReviewReply } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const body = await request.json()
  const { review_text, rating } = body

  if (!review_text?.trim()) {
    return NextResponse.json({ error: '리뷰 내용을 입력해주세요' }, { status: 400 })
  }

  try {
    const result = await generateReviewReply({
      shopName: shop.name,
      shopType: shop.shop_type,
      ownerTone: shop.default_tone,
      signature: shop.signature ?? '',
      bannedWords: shop.banned_words ?? [],
      reviewText: review_text,
      rating,
    })

    const { data: review, error: reviewError } = await supabase.from('reviews').insert({
      shop_id: shop.id,
      review_text,
      rating: rating || null,
      sentiment: result.sentiment,
      risk_level: result.risk_level,
    }).select().single()

    if (reviewError || !review) {
      return NextResponse.json({ error: '리뷰 저장에 실패했습니다' }, { status: 500 })
    }

    const { error: replyError } = await supabase.from('review_replies').insert({
      review_id: review.id,
      reply_text: result.reply_text,
      status: 'draft',
    })

    if (replyError) {
      return NextResponse.json({ error: '답글 저장에 실패했습니다' }, { status: 500 })
    }

    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: 'AI 답글 생성에 실패했습니다' }, { status: 500 })
  }
}
