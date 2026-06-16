import { GoogleGenerativeAI } from '@google/generative-ai'

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey === 'your_gemini_api_key') {
    throw new Error('GEMINI_API_KEY is not configured')
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  return genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })
}

function parseJson<T>(text: string): T {
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  const match = cleaned.match(/\{[\s\S]*?\}(?=\s*$)/) || cleaned.match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`Gemini 응답에서 JSON을 찾을 수 없습니다. Raw: ${text.slice(0, 200)}`)
  try {
    return JSON.parse(match[0]) as T
  } catch (e) {
    throw new Error(`Gemini JSON 파싱 실패: ${(e as Error).message}. Raw: ${match[0].slice(0, 200)}`)
  }
}

export interface OcrResult {
  items: Array<{
    customer_name: string
    phone: string
    appointment_date: string
    appointment_time: string
    service_name: string
    memo: string
    source_type: string
    confidence: { customer_name: number; appointment_date: number; appointment_time: number; service_name: number }
    needs_review: boolean
  }>
}

export async function extractFromImage(imageBase64: string, mimeType: string): Promise<OcrResult> {
  const prompt = `너는 미용실, 네일샵, 피부관리실 예약 화면과 장부 이미지를 읽어 고객 정보를 구조화하는 AI다.

이미지에서 고객명, 예약일, 예약시간, 서비스명, 메모, 연락처를 추출해라.

주의사항:
1. 확실하지 않은 정보는 confidence를 낮게 표시한다 (0~1).
2. 여러 고객이 있으면 배열로 출력한다.
3. 원본에 없는 정보는 만들지 않는다.
4. 날짜는 YYYY-MM-DD 형식으로 변환한다.
5. needs_review는 confidence가 0.7 미만인 필드가 하나라도 있으면 true.

반드시 아래 JSON 형식으로만 응답한다:
{"items":[{"customer_name":"","phone":"","appointment_date":"","appointment_time":"","service_name":"","memo":"","source_type":"naver_reservation","confidence":{"customer_name":0.9,"appointment_date":0.9,"appointment_time":0.9,"service_name":0.9},"needs_review":false}]}`

  const result = await getModel().generateContent([
    prompt,
    { inlineData: { mimeType, data: imageBase64 } },
  ])
  return parseJson<OcrResult>(result.response.text())
}

export interface MessageInput {
  shopName: string
  shopType: string
  ownerTone: string
  signature: string
  bannedWords: string[] | null
  customerName: string
  lastVisitDate: string
  appointmentDate?: string
  serviceName: string
  memo?: string
  messageType: string
  tone?: string
}

export interface MessageResult {
  message_type: string
  message_text: string
  tone: string
  is_marketing_risk: boolean
  risk_notice: string
  short_version: string
  formal_version: string
}

const messageTypeLabel: Record<string, string> = {
  reservation_reminder: '예약 전날/당일 안내',
  thank_you: '방문 후 감사 메시지',
  review_request: '후기 요청',
  revisit: '재방문 유도',
  dormant: '휴면 고객 연락',
}

export async function generateMessage(input: MessageInput): Promise<MessageResult> {
  const prompt = `너는 미용실, 네일샵, 피부관리실 원장님을 돕는 AI 연락비서다.

조건:
1. 광고처럼 쓰지 않는다. 고객을 압박하지 않는다.
2. 문장은 짧고 자연스럽게 쓴다.
3. 할인/이벤트/쿠폰 포함 시 is_marketing_risk를 true로 표시한다.
4. 피해야 할 표현: ${(input.bannedWords ?? []).join(', ')} 및 질병, 치료, 보장, 100%, 무조건
5. 말투: ${input.ownerTone}
6. 톤 요청: ${input.tone || '기본'}

[매장] 업종:${input.shopType} 매장명:${input.shopName} 서명:${input.signature}
[고객] 이름:${input.customerName} 최근방문:${input.lastVisitDate} 서비스:${input.serviceName}${input.appointmentDate ? ` 예약일:${input.appointmentDate}` : ''}${input.memo ? ` 메모:${input.memo}` : ''}
[유형] ${messageTypeLabel[input.messageType] || input.messageType}

반드시 아래 JSON으로만 응답:
{"message_type":"","message_text":"","tone":"","is_marketing_risk":false,"risk_notice":"","short_version":"","formal_version":""}`

  const result = await getModel().generateContent(prompt)
  return parseJson<MessageResult>(result.response.text())
}

export interface ReviewReplyInput {
  shopName: string
  shopType: string
  ownerTone: string
  signature: string
  bannedWords: string[] | null
  reviewText: string
  rating?: number
}

export interface ReviewReplyResult {
  sentiment: 'positive' | 'neutral' | 'negative'
  risk_level: 'low' | 'medium' | 'high'
  reply_text: string
  alternative_reply: string
  internal_note: string
  recommended_next_action: string
}

export async function generateReviewReply(input: ReviewReplyInput): Promise<ReviewReplyResult> {
  const prompt = `너는 소상공인 매장의 리뷰 답글을 작성하는 AI다.

조건:
1. 고객 리뷰 내용을 구체적으로 반영한다.
2. 긍정 리뷰: 감사와 재방문 기대. 부정 리뷰: 사과+개선 의지 (반박 금지).
3. 과장/보장/의료 표현 금지. 피해야 할 표현: ${(input.bannedWords ?? []).join(', ')}
4. 말투: ${input.ownerTone}

[매장] 업종:${input.shopType} 매장명:${input.shopName} 서명:${input.signature}
[리뷰] ${input.reviewText}${input.rating ? ` (별점:${input.rating}점)` : ''}

반드시 아래 JSON으로만 응답:
{"sentiment":"positive","risk_level":"low","reply_text":"","alternative_reply":"","internal_note":"","recommended_next_action":""}`

  const result = await getModel().generateContent(prompt)
  return parseJson<ReviewReplyResult>(result.response.text())
}
