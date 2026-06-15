export type ShopType = 'nail' | 'hair' | 'skin' | 'pt' | 'etc'
export type TaskType = 'reservation_reminder' | 'thank_you' | 'review_request' | 'revisit' | 'dormant'
export type TaskStatus = 'pending' | 'done' | 'snoozed' | 'skipped'
export type ConsentStatus = 'unknown' | 'info_only' | 'marketing_agreed' | 'marketing_denied'
export type Sentiment = 'positive' | 'neutral' | 'negative'
export type RiskLevel = 'low' | 'medium' | 'high'

export interface Shop {
  id: string
  user_id: string
  name: string
  shop_type: ShopType
  owner_name: string | null
  default_tone: string | null
  default_revisit_days: number
  signature: string | null
  banned_words: string[] | null
  created_at: string
}

export interface Customer {
  id: string
  shop_id: string
  name: string
  phone_masked: string | null
  tags: string[]
  consent_status: ConsentStatus
  memo: string | null
  created_at: string
  deleted_at: string | null
}

export interface Appointment {
  id: string
  shop_id: string
  customer_id: string
  service_name: string
  appointment_at: string
  visit_completed: boolean
  source_type: 'capture' | 'manual'
  memo: string | null
  created_at: string
}

export interface ContactTask {
  id: string
  shop_id: string
  customer_id: string
  appointment_id: string | null
  task_type: TaskType
  due_date: string
  status: TaskStatus
  priority_score: number
  created_at: string
  completed_at: string | null
  customers?: Customer
  appointments?: Appointment
}

export interface GeneratedMessage {
  id: string
  contact_task_id: string
  customer_id: string
  message_type: string
  message_text: string
  is_marketing_risk: boolean
  risk_notice: string | null
  tone: string
  created_at: string
}

export interface CaptureUpload {
  id: string
  shop_id: string
  image_url: string
  source_type: string
  status: 'uploaded' | 'processing' | 'completed' | 'failed'
  delete_after: string
  created_at: string
  deleted_at: string | null
}

export interface ExtractedData {
  customer_name: string
  phone: string
  appointment_date: string
  appointment_time: string
  service_name: string
  memo: string
  source_type: string
}

export interface ConfidenceData {
  customer_name: number
  appointment_date: number
  appointment_time: number
  service_name: number
}

export interface ExtractionItem {
  id: string
  capture_upload_id: string
  extracted_json: ExtractedData
  confidence_json: ConfidenceData
  needs_review: boolean
  confirmed: boolean
  created_at: string
}

export interface Review {
  id: string
  shop_id: string
  customer_id: string | null
  source: string | null
  review_text: string
  rating: number | null
  sentiment: Sentiment | null
  risk_level: RiskLevel | null
  created_at: string
}

export interface ReviewReply {
  id: string
  review_id: string
  reply_text: string
  status: 'draft' | 'copied' | 'posted'
  created_at: string
}

export interface TodayTaskSummary {
  total: number
  reservation_reminder: number
  thank_you: number
  review_request: number
  revisit: number
  dormant: number
}
