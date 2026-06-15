# 오늘연락 AI — 원장님 알림비서 MVP 설계 문서

**작성일:** 2026-06-15  
**상태:** 승인됨  

---

## 1. 제품 개요

1인 미용실·네일샵·피부관리실 원장님이 네이버 예약·카카오톡 예약·수기 장부 캡처를 업로드하면, AI가 고객명·예약일·서비스명을 추출하고 오늘 연락할 고객 목록과 카톡 문구를 자동으로 정리해주는 모바일 웹앱 MVP.

**핵심 정의:** 예약 이후 연락 누락을 줄이는 도구. 예약 접수 시스템이 아님.

---

## 2. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js 14 (App Router) | 프론트+백엔드 통합, Vercel 배포 최적 |
| 스타일링 | Tailwind CSS | 빠른 모바일 UI 구성 |
| 백엔드 | Next.js API Routes | 별도 서버 불필요, Vercel 무료 배포 |
| DB | Supabase PostgreSQL | 무료 티어, RLS 인증 연동 |
| 인증 | Supabase Auth | 이메일 + Google 소셜 로그인 |
| 파일 저장 | Supabase Storage | 캡처 이미지 저장, 24h 자동 삭제 |
| AI (OCR + 문구 생성) | Google Gemini 2.0 Flash | 무료 티어 (1,500 req/일), 한국어 우수, 멀티모달 |
| 배포 | Vercel | 무료, Next.js 최적화 |

---

## 3. 아키텍처

```
모바일 브라우저
  │
  ▼
Next.js (Vercel)
  ├── app/(auth)/         로그인·회원가입
  ├── app/(app)/          인증 후 앱 (미들웨어로 보호)
  └── app/api/            AI 처리 API Routes
        ├── captures/         OCR (Gemini Vision 동기 호출)
        ├── contact-tasks/    오늘연락함 조회
        ├── messages/         문구 생성
        └── reviews/reply/    리뷰 답글 생성
  │
  ├── Supabase DB (PostgreSQL)
  ├── Supabase Storage (캡처 이미지)
  └── Supabase Auth
```

**처리 방식:** 동기(Synchronous) — 이미지 업로드 → API Route에서 Gemini Vision 즉시 호출 → 결과 반환. Vercel 함수 실행 시간(10초) 내 처리 가능(Gemini Vision 평균 3~5초). 이미지는 클라이언트에서 압축 후 업로드.

---

## 4. 폴더 구조

```
vibe_alarmsecretary/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx              # 인증 체크 + 하단 네비게이션
│   │   ├── page.tsx                # 오늘연락함 (홈)
│   │   ├── upload/
│   │   │   ├── page.tsx            # 캡처 업로드
│   │   │   └── confirm/page.tsx    # OCR 결과 확인·수정
│   │   ├── customers/
│   │   │   ├── page.tsx            # 고객 목록
│   │   │   ├── new/page.tsx        # 수동 고객 등록
│   │   │   └── [id]/page.tsx       # 고객 카드 상세
│   │   ├── messages/
│   │   │   └── [taskId]/page.tsx   # 메시지 생성·발송
│   │   ├── reviews/
│   │   │   └── page.tsx            # 리뷰 답글 생성
│   │   └── settings/
│   │       └── page.tsx            # 매장 프로필 설정
│   ├── api/
│   │   ├── captures/route.ts           # POST: 이미지 → Gemini OCR
│   │   ├── captures/[id]/confirm/route.ts  # POST: 확인 후 고객카드 생성
│   │   ├── contact-tasks/today/route.ts    # GET: 오늘연락함
│   │   ├── messages/route.ts           # POST: 문구 생성
│   │   ├── reviews/reply/route.ts      # POST: 리뷰 답글 생성
│   │   └── customers/route.ts          # GET/POST: 고객 관리
│   └── layout.tsx
├── components/
│   ├── ui/                 # Button, Card, Input, Badge 등 기본 컴포넌트
│   ├── capture/            # 업로드·OCR 확인 컴포넌트
│   ├── messages/           # 메시지 카드, 복사·공유 버튼
│   └── layout/             # 하단 네비, 헤더
├── lib/
│   ├── supabase/
│   │   ├── client.ts       # 브라우저용 클라이언트
│   │   └── server.ts       # 서버용 클라이언트
│   ├── gemini.ts           # Gemini API 호출 유틸 (OCR + 문구 생성)
│   └── tasks.ts            # 연락 태스크 자동 생성 로직
├── types/index.ts
└── middleware.ts           # 인증 미들웨어
```

---

## 5. 데이터베이스 스키마

```sql
-- 매장 (1 유저 = 1 매장, MVP 기준)
shops (
  id uuid PK,
  user_id uuid FK→auth.users,
  name text NOT NULL,
  shop_type text,           -- nail/hair/skin/pt/etc
  owner_name text,
  default_tone text,
  default_revisit_days integer DEFAULT 28,
  signature text,
  banned_words text[],
  created_at timestamptz
)

-- 캡처 업로드
capture_uploads (
  id uuid PK,
  shop_id uuid FK→shops,
  image_url text,
  source_type text,         -- naver/kakao/ledger/etc
  status text,              -- uploaded/processing/completed/failed
  delete_after timestamptz, -- 기본 24시간 후
  created_at timestamptz,
  deleted_at timestamptz
)

-- OCR 추출 결과 (원장님 확인 전 임시)
extraction_items (
  id uuid PK,
  capture_upload_id uuid FK→capture_uploads,
  extracted_json jsonb,     -- customer_name, phone, appointment_date 등
  confidence_json jsonb,    -- 필드별 신뢰도 0~1
  needs_review boolean,
  confirmed boolean DEFAULT false,
  created_at timestamptz
)

-- 고객 카드
customers (
  id uuid PK,
  shop_id uuid FK→shops,
  name text NOT NULL,
  phone_masked text,        -- 화면 표시용 마스킹
  tags text[],              -- 신규/단골/휴면/VIP
  consent_status text,      -- unknown/info_only/marketing_agreed/marketing_denied
  memo text,
  created_at timestamptz,
  deleted_at timestamptz
)

-- 예약
appointments (
  id uuid PK,
  shop_id uuid FK→shops,
  customer_id uuid FK→customers,
  service_name text,
  appointment_at timestamptz,
  visit_completed boolean DEFAULT false,
  source_type text,         -- capture/manual
  memo text,
  created_at timestamptz
)

-- 오늘연락 태스크
contact_tasks (
  id uuid PK,
  shop_id uuid FK→shops,
  customer_id uuid FK→customers,
  appointment_id uuid FK→appointments,
  task_type text,           -- reservation_reminder/thank_you/review_request/revisit/dormant
  due_date date NOT NULL,
  status text DEFAULT 'pending', -- pending/done/snoozed/skipped
  priority_score integer,
  created_at timestamptz,
  completed_at timestamptz
)

-- 생성된 메시지
generated_messages (
  id uuid PK,
  contact_task_id uuid FK→contact_tasks,
  customer_id uuid FK→customers,
  message_type text,
  message_text text,
  is_marketing_risk boolean DEFAULT false,
  risk_notice text,
  tone text,
  created_at timestamptz
)

-- 발송 로그
send_logs (
  id uuid PK,
  generated_message_id uuid FK→generated_messages,
  send_method text,         -- copy/share/sms/manual
  status text,
  created_at timestamptz
)

-- 리뷰
reviews (
  id uuid PK,
  shop_id uuid FK→shops,
  review_text text,
  rating integer,
  sentiment text,           -- positive/neutral/negative
  risk_level text,          -- low/medium/high
  created_at timestamptz
)

-- 리뷰 답글
review_replies (
  id uuid PK,
  review_id uuid FK→reviews,
  reply_text text,
  status text DEFAULT 'draft', -- draft/copied
  created_at timestamptz
)
```

**RLS 정책:** 모든 테이블에 `shop_id` 기반 Row Level Security 적용. 본인 매장 데이터만 접근 가능.

---

## 6. 핵심 화면 흐름

### 6-1. 오늘연락함 (홈)

- 상단: "오늘 연락할 고객 N명"
- 태스크 유형별 카드 (예약 안내 / 방문 감사 / 후기 요청 / 재방문 연락)
- 카드 탭 → 해당 고객 목록 → 고객 탭 → 메시지 생성 화면

### 6-2. 캡처 업로드

1. 사진 선택 (카메라 또는 갤러리)
2. 클라이언트에서 이미지 압축 (max 1MB)
3. Supabase Storage 업로드
4. `/api/captures` POST → Gemini Vision OCR
5. 결과 확인 화면: 추출 필드 표시, 신뢰도 낮은 항목 노란색
6. 원장님 확인·수정 후 저장 → 고객카드 + 연락 태스크 자동 생성

### 6-3. 메시지 생성

1. 태스크 선택 → `/api/messages` POST
2. Gemini가 매장 말투·금지어 반영한 문구 생성
3. 톤 변경 버튼 (친근하게/담백하게/정중하게/짧게)
4. 복사 / Web Share API 공유 / 문자로 열기
5. "발송 완료" 탭 → `contact_tasks.status = done`

### 6-4. 리뷰 답글

1. 리뷰 텍스트 붙여넣기
2. `/api/reviews/reply` POST → Gemini 감정 분석 + 답글 생성
3. 부정 리뷰 시 위험도(low/medium/high) 표시
4. 복사 후 플랫폼에 직접 등록

---

## 7. AI 처리 (Gemini 2.0 Flash)

### OCR 프롬프트 목표
- 이미지에서 고객명, 예약일, 시간, 서비스명, 메모 추출
- 신뢰도(0~1) 필드별 계산
- JSON 구조화 응답

### 메시지 생성 프롬프트 목표
- 매장 업종·말투·금지어 반영
- 광고성 표현 감지 시 `is_marketing_risk: true`
- 톤 변형 4종 제공 (친근/담백/정중/짧게)

### 리뷰 답글 프롬프트 목표
- 감정 분석 (positive/neutral/negative)
- 위험도 판단 (high = 부정 리뷰)
- 매장 말투 반영한 답글 초안

---

## 8. 연락 태스크 자동 생성 로직

캡처 확인 저장 시 `lib/tasks.ts`에서 자동 생성:

```
appointment_date = 내일   → reservation_reminder (due: 오늘)
appointment_date = 오늘   → thank_you (due: 내일), review_request (due: D+2)
visit_completed = true    → revisit (due: 방문일 + revisit_days)
days_since_last_visit ≥ 60 → dormant (due: 오늘)
```

우선순위 점수:
```
priority_score = 긴급도×35 + 매출가능성×25 + 고객중요도×20
              + 경과일×10 + 부정이슈×10
```

---

## 9. 개인정보 보호

- 연락처: DB에 마스킹 값만 저장 (`010-****-5678`)
- 캡처 원본: Supabase Storage에 저장, `delete_after = now() + 24h` 크론잡으로 삭제
- 고객 삭제: soft delete (`deleted_at` 설정)
- RLS: 매장별 데이터 완전 분리
- 로그: 전화번호·이미지 URL 불필요한 로그 제외

---

## 10. MVP 제외 기능

- 자동 발송 (카카오톡, 알림톡, 문자)
- 네이버 예약 자동 크롤링
- 특정 카톡방 자동 오픈
- iOS SMS 본문 자동 주입
- 복잡한 매출 관리
- 다매장 관리

---

## 11. 검수 기준 (Definition of Done)

| 항목 | 기준 |
|---|---|
| 회원가입/로그인 | 이메일 + Google 로그인 가능 |
| 매장 등록 | 업종·말투·재방문 주기 저장 |
| 캡처 업로드 | 이미지 업로드 및 OCR 결과 표시 |
| OCR 확인 | 수정 후 저장 → 고객카드 자동 생성 |
| 오늘연락함 | 오늘 연락할 고객 목록 자동 표시 |
| 메시지 생성 | 유형별 문구 생성 + 톤 변경 |
| 복사/공유 | 클립보드 복사 + Web Share API |
| 발송 완료 | 상태 저장 가능 |
| 리뷰 답글 | 답글 초안 생성 + 위험도 표시 |
| 개인정보 | 고객 삭제·연락처 마스킹·캡처 자동 삭제 |
| 모바일 | 스마트폰에서 전체 흐름 완료 가능 |
