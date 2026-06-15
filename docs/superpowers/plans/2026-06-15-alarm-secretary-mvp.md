# 오늘연락 AI MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 1인샵 원장님이 예약 캡처를 업로드하면 AI가 고객 정보를 추출하고 오늘 연락할 고객과 카톡 문구를 정리해주는 모바일 웹앱 MVP를 구축한다.

**Architecture:** Next.js 14 App Router + Supabase(DB/Auth/Storage) + Google Gemini 2.0 Flash. 이미지 업로드 → API Route에서 Gemini Vision 동기 호출 → OCR 결과 반환 → 원장님 확인 → 고객카드 + 연락 태스크 자동 생성.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, Supabase, @google/generative-ai, Vitest

---

## File Map

```
vibe_alarmsecretary/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (auth)/signup/page.tsx
│   ├── (app)/layout.tsx
│   ├── (app)/page.tsx                        # 오늘연락함
│   ├── (app)/upload/page.tsx                 # 캡처 업로드
│   ├── (app)/upload/confirm/page.tsx         # OCR 확인
│   ├── (app)/customers/page.tsx
│   ├── (app)/customers/new/page.tsx
│   ├── (app)/customers/[id]/page.tsx
│   ├── (app)/messages/[taskId]/page.tsx
│   ├── (app)/reviews/page.tsx
│   ├── (app)/settings/page.tsx
│   └── api/
│       ├── captures/route.ts
│       ├── captures/[id]/confirm/route.ts
│       ├── contact-tasks/today/route.ts
│       ├── messages/route.ts
│       ├── reviews/reply/route.ts
│       └── customers/route.ts
├── components/
│   ├── ui/Button.tsx
│   ├── ui/Card.tsx
│   ├── ui/Input.tsx
│   ├── ui/Badge.tsx
│   ├── layout/BottomNav.tsx
│   ├── layout/Header.tsx
│   ├── capture/ImageUploader.tsx
│   ├── capture/ExtractionForm.tsx
│   └── messages/MessageCard.tsx
├── lib/
│   ├── supabase/client.ts
│   ├── supabase/server.ts
│   ├── gemini.ts
│   └── tasks.ts
├── types/index.ts
├── middleware.ts
└── supabase/schema.sql
```

---

## Task 1: 프로젝트 초기 세팅

**Files:**
- Create: `package.json`, `next.config.ts`, `.env.local`, `tailwind.config.ts`

- [ ] **Step 1: Next.js 프로젝트 생성**

```bash
cd c:\Project\vibe_alarmsecretary
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=no --import-alias="@/*"
```

프롬프트 응답: 모두 기본값(Enter)

- [ ] **Step 2: 추가 패키지 설치**

```bash
npm install @supabase/supabase-js @supabase/ssr @google/generative-ai
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 3: `.env.local` 파일 생성**

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

Supabase: https://supabase.com → 프로젝트 → Settings → API에서 복사  
Gemini: https://aistudio.google.com → Get API Key

- [ ] **Step 4: `vitest.config.ts` 생성**

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

- [ ] **Step 5: `vitest.setup.ts` 생성**

```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 6: `package.json`에 test 스크립트 추가**

`"scripts"` 블록에 추가:
```json
"test": "vitest",
"test:run": "vitest run"
```

- [ ] **Step 7: 커밋**

```bash
git init
git add .
git commit -m "feat: initial Next.js project setup with Supabase and Gemini"
```

---

## Task 2: TypeScript 타입 정의

**Files:**
- Create: `types/index.ts`

- [ ] **Step 1: `types/index.ts` 생성**

```typescript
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
  owner_name: string
  default_tone: string
  default_revisit_days: number
  signature: string
  banned_words: string[]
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
  status: 'draft' | 'copied'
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
```

- [ ] **Step 2: 커밋**

```bash
git add types/index.ts
git commit -m "feat: add TypeScript type definitions"
```

---

## Task 3: Supabase 스키마 생성

**Files:**
- Create: `supabase/schema.sql`

- [ ] **Step 1: `supabase/schema.sql` 생성**

```sql
-- UUID 확장
create extension if not exists "uuid-ossp";

-- shops
create table shops (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  name text not null,
  shop_type text not null default 'nail',
  owner_name text,
  default_tone text not null default '친절하고 자연스럽게',
  default_revisit_days integer not null default 28,
  signature text,
  banned_words text[] default '{}',
  created_at timestamptz default now()
);

-- capture_uploads
create table capture_uploads (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  image_url text,
  source_type text default 'etc',
  status text not null default 'uploaded',
  delete_after timestamptz default (now() + interval '24 hours'),
  created_at timestamptz default now(),
  deleted_at timestamptz
);

-- extraction_items
create table extraction_items (
  id uuid primary key default uuid_generate_v4(),
  capture_upload_id uuid references capture_uploads not null,
  extracted_json jsonb default '{}',
  confidence_json jsonb default '{}',
  needs_review boolean default true,
  confirmed boolean default false,
  created_at timestamptz default now()
);

-- customers
create table customers (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  name text not null,
  phone_masked text,
  tags text[] default '{}',
  consent_status text default 'unknown',
  memo text,
  created_at timestamptz default now(),
  deleted_at timestamptz
);

-- appointments
create table appointments (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  customer_id uuid references customers not null,
  service_name text not null,
  appointment_at timestamptz not null,
  visit_completed boolean default false,
  source_type text default 'manual',
  memo text,
  created_at timestamptz default now()
);

-- contact_tasks
create table contact_tasks (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  customer_id uuid references customers not null,
  appointment_id uuid references appointments,
  task_type text not null,
  due_date date not null,
  status text default 'pending',
  priority_score integer default 50,
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- generated_messages
create table generated_messages (
  id uuid primary key default uuid_generate_v4(),
  contact_task_id uuid references contact_tasks not null,
  customer_id uuid references customers not null,
  message_type text,
  message_text text,
  is_marketing_risk boolean default false,
  risk_notice text,
  tone text,
  created_at timestamptz default now()
);

-- send_logs
create table send_logs (
  id uuid primary key default uuid_generate_v4(),
  generated_message_id uuid references generated_messages not null,
  send_method text,
  status text,
  created_at timestamptz default now()
);

-- reviews
create table reviews (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  review_text text not null,
  rating integer,
  sentiment text,
  risk_level text,
  created_at timestamptz default now()
);

-- review_replies
create table review_replies (
  id uuid primary key default uuid_generate_v4(),
  review_id uuid references reviews not null,
  reply_text text,
  status text default 'draft',
  created_at timestamptz default now()
);

-- RLS 활성화
alter table shops enable row level security;
alter table capture_uploads enable row level security;
alter table extraction_items enable row level security;
alter table customers enable row level security;
alter table appointments enable row level security;
alter table contact_tasks enable row level security;
alter table generated_messages enable row level security;
alter table send_logs enable row level security;
alter table reviews enable row level security;
alter table review_replies enable row level security;

-- RLS 정책: shops
create policy "shops_owner" on shops
  for all using (user_id = auth.uid());

-- RLS 정책: shop 소속 테이블 (helper function)
create or replace function get_user_shop_ids()
returns setof uuid language sql security definer as $$
  select id from shops where user_id = auth.uid();
$$;

create policy "capture_uploads_owner" on capture_uploads
  for all using (shop_id in (select get_user_shop_ids()));

create policy "extraction_items_owner" on extraction_items
  for all using (
    capture_upload_id in (
      select id from capture_uploads where shop_id in (select get_user_shop_ids())
    )
  );

create policy "customers_owner" on customers
  for all using (shop_id in (select get_user_shop_ids()));

create policy "appointments_owner" on appointments
  for all using (shop_id in (select get_user_shop_ids()));

create policy "contact_tasks_owner" on contact_tasks
  for all using (shop_id in (select get_user_shop_ids()));

create policy "generated_messages_owner" on generated_messages
  for all using (
    customer_id in (
      select id from customers where shop_id in (select get_user_shop_ids())
    )
  );

create policy "send_logs_owner" on send_logs
  for all using (
    generated_message_id in (
      select id from generated_messages
      where customer_id in (
        select id from customers where shop_id in (select get_user_shop_ids())
      )
    )
  );

create policy "reviews_owner" on reviews
  for all using (shop_id in (select get_user_shop_ids()));

create policy "review_replies_owner" on review_replies
  for all using (
    review_id in (
      select id from reviews where shop_id in (select get_user_shop_ids())
    )
  );

-- Supabase Storage 버킷 (대시보드에서 직접 생성 필요)
-- 버킷명: captures, 공개: false
```

- [ ] **Step 2: Supabase 대시보드에서 SQL 실행**

Supabase 프로젝트 → SQL Editor → `supabase/schema.sql` 전체 붙여넣기 → Run

- [ ] **Step 3: Storage 버킷 생성**

Supabase 대시보드 → Storage → New bucket → 이름: `captures`, Public: OFF

- [ ] **Step 4: 커밋**

```bash
git add supabase/schema.sql
git commit -m "feat: add Supabase schema and RLS policies"
```

---

## Task 4: Supabase 클라이언트 + 미들웨어

**Files:**
- Create: `lib/supabase/client.ts`, `lib/supabase/server.ts`, `middleware.ts`

- [ ] **Step 1: `lib/supabase/client.ts` 생성**

```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 2: `lib/supabase/server.ts` 생성**

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

- [ ] **Step 3: `middleware.ts` 생성**

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/signup')

  if (!user && !isAuthRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
```

- [ ] **Step 4: 커밋**

```bash
git add lib/ middleware.ts
git commit -m "feat: add Supabase client utilities and auth middleware"
```

---

## Task 5: 연락 태스크 생성 로직 (TDD)

**Files:**
- Create: `lib/tasks.ts`, `lib/__tests__/tasks.test.ts`

- [ ] **Step 1: 테스트 파일 생성**

```typescript
// lib/__tests__/tasks.test.ts
import { describe, it, expect } from 'vitest'
import { generateContactTasks, maskPhone } from '../tasks'

describe('maskPhone', () => {
  it('11자리 번호를 마스킹한다', () => {
    expect(maskPhone('01012345678')).toBe('010-****-5678')
  })
  it('하이픈 포함 번호도 마스킹한다', () => {
    expect(maskPhone('010-1234-5678')).toBe('010-****-5678')
  })
  it('인식 불가한 번호는 ****을 반환한다', () => {
    expect(maskPhone('abc')).toBe('****')
  })
})

describe('generateContactTasks', () => {
  const base = {
    shopId: 'shop-1',
    customerId: 'cust-1',
    appointmentId: 'appt-1',
    revisitDays: 28,
    visitCompleted: false,
  }

  it('내일 예약이면 오늘 reservation_reminder 태스크를 생성한다', () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dateStr = tomorrow.toISOString().split('T')[0]

    const tasks = generateContactTasks({ ...base, appointmentDate: dateStr })
    expect(tasks).toHaveLength(1)
    expect(tasks[0].task_type).toBe('reservation_reminder')
    expect(tasks[0].priority_score).toBe(90)
  })

  it('방문 완료 시 thank_you, review_request, revisit 태스크를 생성한다', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const dateStr = yesterday.toISOString().split('T')[0]

    const tasks = generateContactTasks({ ...base, appointmentDate: dateStr, visitCompleted: true })
    const types = tasks.map(t => t.task_type)
    expect(types).toContain('thank_you')
    expect(types).toContain('review_request')
    expect(types).toContain('revisit')
  })

  it('마지막 방문이 60일 이상이면 dormant 태스크를 생성한다', () => {
    const longAgo = new Date()
    longAgo.setDate(longAgo.getDate() - 65)
    const dateStr = longAgo.toISOString().split('T')[0]

    const tasks = generateContactTasks({
      ...base,
      appointmentDate: dateStr,
      lastVisitDate: dateStr,
      visitCompleted: false,
    })
    const types = tasks.map(t => t.task_type)
    expect(types).toContain('dormant')
  })
})
```

- [ ] **Step 2: 테스트 실행 (실패 확인)**

```bash
npx vitest run lib/__tests__/tasks.test.ts
```

Expected: FAIL (tasks.ts 없음)

- [ ] **Step 3: `lib/tasks.ts` 구현**

```typescript
export interface TaskInput {
  appointmentDate: string
  visitCompleted: boolean
  lastVisitDate?: string
  revisitDays: number
  customerId: string
  shopId: string
  appointmentId: string
}

export interface TaskToCreate {
  shop_id: string
  customer_id: string
  appointment_id: string
  task_type: string
  due_date: string
  status: 'pending'
  priority_score: number
}

function toDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86400000)
}

export function generateContactTasks(input: TaskInput): TaskToCreate[] {
  const tasks: TaskToCreate[] = []
  const today = toDateOnly(new Date())
  const apptDate = toDateOnly(new Date(input.appointmentDate))
  const diff = diffDays(apptDate, today)

  const base = {
    shop_id: input.shopId,
    customer_id: input.customerId,
    appointment_id: input.appointmentId,
    status: 'pending' as const,
  }

  if (diff === 1) {
    tasks.push({ ...base, task_type: 'reservation_reminder', due_date: formatDate(today), priority_score: 90 })
  }
  if (diff === 0) {
    tasks.push({ ...base, task_type: 'reservation_reminder', due_date: formatDate(today), priority_score: 95 })
  }

  if (input.visitCompleted) {
    const d1 = new Date(apptDate); d1.setDate(d1.getDate() + 1)
    const d2 = new Date(apptDate); d2.setDate(d2.getDate() + 2)
    const dr = new Date(apptDate); dr.setDate(dr.getDate() + input.revisitDays)

    tasks.push({ ...base, task_type: 'thank_you', due_date: formatDate(d1), priority_score: 80 })
    tasks.push({ ...base, task_type: 'review_request', due_date: formatDate(d2), priority_score: 70 })
    tasks.push({ ...base, task_type: 'revisit', due_date: formatDate(dr), priority_score: 60 })
  }

  if (input.lastVisitDate) {
    const lastVisit = toDateOnly(new Date(input.lastVisitDate))
    if (diffDays(today, lastVisit) >= 60) {
      tasks.push({ ...base, task_type: 'dormant', due_date: formatDate(today), priority_score: 50 })
    }
  }

  return tasks
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 11) return `${digits.slice(0, 3)}-****-${digits.slice(7)}`
  if (digits.length === 10) return `${digits.slice(0, 3)}-***-${digits.slice(6)}`
  return '****'
}
```

- [ ] **Step 4: 테스트 재실행 (통과 확인)**

```bash
npx vitest run lib/__tests__/tasks.test.ts
```

Expected: PASS (4 tests)

- [ ] **Step 5: 커밋**

```bash
git add lib/tasks.ts lib/__tests__/tasks.test.ts
git commit -m "feat: add contact task generation logic with tests"
```

---

## Task 6: Gemini 유틸리티

**Files:**
- Create: `lib/gemini.ts`

- [ ] **Step 1: `lib/gemini.ts` 생성**

```typescript
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

function parseJson<T>(text: string): T {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Gemini 응답에서 JSON을 찾을 수 없습니다')
  return JSON.parse(match[0]) as T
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

  const result = await model.generateContent([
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
  bannedWords: string[]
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
4. 피해야 할 표현: ${input.bannedWords.join(', ')} 및 질병, 치료, 보장, 100%, 무조건
5. 말투: ${input.ownerTone}
6. 톤 요청: ${input.tone || '기본'}

[매장] 업종:${input.shopType} 매장명:${input.shopName} 서명:${input.signature}
[고객] 이름:${input.customerName} 최근방문:${input.lastVisitDate} 서비스:${input.serviceName}${input.appointmentDate ? ` 예약일:${input.appointmentDate}` : ''}${input.memo ? ` 메모:${input.memo}` : ''}
[유형] ${messageTypeLabel[input.messageType] || input.messageType}

반드시 아래 JSON으로만 응답:
{"message_type":"","message_text":"","tone":"","is_marketing_risk":false,"risk_notice":"","short_version":"","formal_version":""}`

  const result = await model.generateContent(prompt)
  return parseJson<MessageResult>(result.response.text())
}

export interface ReviewReplyInput {
  shopName: string
  shopType: string
  ownerTone: string
  signature: string
  bannedWords: string[]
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
3. 과장/보장/의료 표현 금지. 피해야 할 표현: ${input.bannedWords.join(', ')}
4. 말투: ${input.ownerTone}

[매장] 업종:${input.shopType} 매장명:${input.shopName} 서명:${input.signature}
[리뷰] ${input.reviewText}${input.rating ? ` (별점:${input.rating}점)` : ''}

반드시 아래 JSON으로만 응답:
{"sentiment":"positive","risk_level":"low","reply_text":"","alternative_reply":"","internal_note":"","recommended_next_action":""}`

  const result = await model.generateContent(prompt)
  return parseJson<ReviewReplyResult>(result.response.text())
}
```

- [ ] **Step 2: 커밋**

```bash
git add lib/gemini.ts
git commit -m "feat: add Gemini utility for OCR and message generation"
```

---

## Task 7: 기본 UI 컴포넌트

**Files:**
- Create: `components/ui/Button.tsx`, `components/ui/Card.tsx`, `components/ui/Input.tsx`, `components/ui/Badge.tsx`

- [ ] **Step 1: `components/ui/Button.tsx` 생성**

```typescript
import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
}

const variants = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800',
  secondary: 'bg-gray-100 text-gray-800 hover:bg-gray-200 active:bg-gray-300',
  ghost: 'bg-transparent text-gray-600 hover:bg-gray-100',
  danger: 'bg-red-500 text-white hover:bg-red-600',
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
}

export function Button({ variant = 'primary', size = 'md', fullWidth, className = '', children, disabled, ...props }: ButtonProps) {
  return (
    <button
      className={`
        ${variants[variant]} ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        font-medium rounded-xl transition-colors duration-150
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
```

- [ ] **Step 2: `components/ui/Card.tsx` 생성**

```typescript
import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md' | 'lg'
}

export function Card({ padding = 'md', className = '', children, ...props }: CardProps) {
  const paddings = { sm: 'p-3', md: 'p-4', lg: 'p-6' }
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${paddings[padding]} ${className}`} {...props}>
      {children}
    </div>
  )
}
```

- [ ] **Step 3: `components/ui/Input.tsx` 생성**

```typescript
import { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  warning?: boolean
}

export function Input({ label, error, warning, className = '', ...props }: InputProps) {
  const borderClass = error ? 'border-red-400 focus:ring-red-300' : warning ? 'border-yellow-400 focus:ring-yellow-300' : 'border-gray-200 focus:ring-indigo-300'
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
      <input
        className={`w-full px-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 transition ${borderClass} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      {warning && !error && <p className="text-xs text-yellow-600">확인이 필요한 항목입니다</p>}
    </div>
  )
}
```

- [ ] **Step 4: `components/ui/Badge.tsx` 생성**

```typescript
interface BadgeProps {
  label: string
  color?: 'indigo' | 'yellow' | 'red' | 'green' | 'gray'
}

const colors = {
  indigo: 'bg-indigo-100 text-indigo-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  red: 'bg-red-100 text-red-700',
  green: 'bg-green-100 text-green-700',
  gray: 'bg-gray-100 text-gray-600',
}

export function Badge({ label, color = 'indigo' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors[color]}`}>
      {label}
    </span>
  )
}
```

- [ ] **Step 5: 커밋**

```bash
git add components/ui/
git commit -m "feat: add base UI components"
```

---

## Task 8: 레이아웃 + 하단 네비게이션

**Files:**
- Create: `components/layout/BottomNav.tsx`, `components/layout/Header.tsx`, `app/(app)/layout.tsx`, `app/layout.tsx`

- [ ] **Step 1: `app/layout.tsx` 생성**

```typescript
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '오늘연락 AI — 원장님 알림비서',
  description: '예약 캡처 한 장이면, 오늘 연락할 고객과 보낼 문구가 정리됩니다.',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className={`${inter.className} bg-gray-50 antialiased`}>{children}</body>
    </html>
  )
}
```

- [ ] **Step 2: `components/layout/Header.tsx` 생성**

```typescript
import Link from 'next/link'

interface HeaderProps {
  title?: string
  back?: boolean
  rightHref?: string
  rightLabel?: string
}

export function Header({ title = '오늘연락 AI', back, rightHref, rightLabel }: HeaderProps) {
  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
      {back ? (
        <Link href="/" className="text-gray-500 text-sm">← 뒤로</Link>
      ) : (
        <span className="text-base font-bold text-indigo-600">오늘연락 AI</span>
      )}
      <h1 className="text-sm font-semibold text-gray-800 absolute left-1/2 -translate-x-1/2">{title}</h1>
      {rightHref ? (
        <Link href={rightHref} className="text-sm text-indigo-600">{rightLabel}</Link>
      ) : (
        <div className="w-12" />
      )}
    </header>
  )
}
```

- [ ] **Step 3: `components/layout/BottomNav.tsx` 생성**

```typescript
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/', label: '연락함', icon: '📋' },
  { href: '/upload', label: '업로드', icon: '📷' },
  { href: '/customers', label: '고객', icon: '👤' },
  { href: '/reviews', label: '리뷰', icon: '⭐' },
  { href: '/settings', label: '설정', icon: '⚙️' },
]

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-10 bg-white border-t border-gray-100 pb-safe">
      <div className="flex">
        {navItems.map(({ href, label, icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link key={href} href={href} className={`flex-1 flex flex-col items-center py-2 gap-0.5 text-xs ${active ? 'text-indigo-600 font-semibold' : 'text-gray-400'}`}>
              <span className="text-lg">{icon}</span>
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
```

- [ ] **Step 4: `app/(app)/layout.tsx` 생성**

```typescript
import { BottomNav } from '@/components/layout/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 pb-20">{children}</main>
      <BottomNav />
    </div>
  )
}
```

- [ ] **Step 5: 커밋**

```bash
git add app/layout.tsx app/\(app\)/layout.tsx components/layout/
git commit -m "feat: add app layout with bottom navigation"
```

---

## Task 9: 로그인 / 회원가입 페이지

**Files:**
- Create: `app/(auth)/login/page.tsx`, `app/(auth)/signup/page.tsx`

- [ ] **Step 1: `app/(auth)/login/page.tsx` 생성**

```typescript
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/')
  }

  async function handleGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/` },
    })
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-gray-50">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-indigo-600 text-center mb-1">오늘연락 AI</h1>
        <p className="text-sm text-gray-500 text-center mb-8">원장님 알림비서</p>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <Input label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          <Input label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="비밀번호" />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? '로그인 중...' : '로그인'}
          </Button>
        </form>

        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-400">또는</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <Button variant="secondary" fullWidth onClick={handleGoogle}>
          Google로 계속하기
        </Button>

        <p className="text-center text-sm text-gray-500 mt-6">
          계정이 없으신가요?{' '}
          <Link href="/signup" className="text-indigo-600 font-medium">회원가입</Link>
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: `app/(auth)/signup/page.tsx` 생성**

```typescript
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    setDone(true)
  }

  if (done) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <p className="text-2xl mb-2">📧</p>
        <h2 className="text-lg font-semibold mb-1">이메일을 확인해주세요</h2>
        <p className="text-sm text-gray-500">{email}으로 확인 메일을 보냈습니다</p>
        <Link href="/login" className="mt-6 text-indigo-600 text-sm font-medium">로그인 화면으로</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-gray-50">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-indigo-600 text-center mb-1">오늘연락 AI</h1>
        <p className="text-sm text-gray-500 text-center mb-8">무료로 시작하기</p>
        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <Input label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          <Input label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="8자 이상" minLength={8} />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={loading} fullWidth>
            {loading ? '처리 중...' : '회원가입'}
          </Button>
        </form>
        <p className="text-center text-sm text-gray-500 mt-6">
          이미 계정이 있으신가요?{' '}
          <Link href="/login" className="text-indigo-600 font-medium">로그인</Link>
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 커밋**

```bash
git add app/\(auth\)/
git commit -m "feat: add login and signup pages"
```

---

## Task 10: 매장 설정 페이지 (온보딩)

**Files:**
- Create: `app/(app)/settings/page.tsx`

- [ ] **Step 1: `app/(app)/settings/page.tsx` 생성**

```typescript
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Header } from '@/components/layout/Header'
import type { Shop } from '@/types'

const SHOP_TYPES = [
  { value: 'nail', label: '네일샵' },
  { value: 'hair', label: '미용실' },
  { value: 'skin', label: '피부관리실' },
  { value: 'pt', label: 'PT/필라테스' },
  { value: 'etc', label: '기타' },
]

export default function SettingsPage() {
  const supabase = createClient()
  const [shop, setShop] = useState<Partial<Shop>>({
    name: '', shop_type: 'nail', owner_name: '',
    default_tone: '친절하고 자연스럽게', default_revisit_days: 28,
    signature: '', banned_words: [],
  })
  const [bannedInput, setBannedInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
      if (data) { setShop(data); setBannedInput((data.banned_words || []).join(', ')) }
    }
    load()
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const payload = {
      ...shop,
      user_id: user.id,
      banned_words: bannedInput.split(',').map(w => w.trim()).filter(Boolean),
    }

    if (shop.id) {
      await supabase.from('shops').update(payload).eq('id', shop.id)
    } else {
      const { data } = await supabase.from('shops').insert(payload).select().single()
      if (data) setShop(data)
    }
    setSaved(true)
    setLoading(false)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="매장 설정" />
      <form onSubmit={handleSave} className="px-4 py-6 flex flex-col gap-5">
        <Input label="매장명 *" value={shop.name || ''} onChange={e => setShop(p => ({ ...p, name: e.target.value }))} required placeholder="오늘네일" />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">업종 *</label>
          <div className="grid grid-cols-3 gap-2">
            {SHOP_TYPES.map(({ value, label }) => (
              <button key={value} type="button"
                onClick={() => setShop(p => ({ ...p, shop_type: value as Shop['shop_type'] }))}
                className={`py-2 rounded-xl text-sm font-medium border transition ${shop.shop_type === value ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <Input label="원장님 이름" value={shop.owner_name || ''} onChange={e => setShop(p => ({ ...p, owner_name: e.target.value }))} placeholder="김원장" />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">기본 말투 *</label>
          <div className="flex flex-col gap-2">
            {['친절하고 자연스럽게', '담백하고 간결하게', '정중하고 격식있게'].map(tone => (
              <button key={tone} type="button"
                onClick={() => setShop(p => ({ ...p, default_tone: tone }))}
                className={`py-2.5 px-4 rounded-xl text-sm text-left border transition ${shop.default_tone === tone ? 'bg-indigo-50 text-indigo-700 border-indigo-300' : 'bg-white text-gray-600 border-gray-200'}`}>
                {tone}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">기본 재방문 주기 (일)</label>
          <input type="number" min={7} max={365}
            value={shop.default_revisit_days || 28}
            onChange={e => setShop(p => ({ ...p, default_revisit_days: Number(e.target.value) }))}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>

        <Input label="서명 문구" value={shop.signature || ''} onChange={e => setShop(p => ({ ...p, signature: e.target.value }))} placeholder="오늘네일 김원장 드림" />

        <Input label="피해야 할 표현 (쉼표 구분)" value={bannedInput} onChange={e => setBannedInput(e.target.value)} placeholder="최고, 완벽, 무조건, 100%" />

        <Button type="submit" disabled={loading} fullWidth size="lg">
          {saved ? '✓ 저장되었습니다' : loading ? '저장 중...' : '저장하기'}
        </Button>
      </form>
    </div>
  )
}
```

- [ ] **Step 2: 커밋**

```bash
git add app/\(app\)/settings/
git commit -m "feat: add shop settings (onboarding) page"
```

---

## Task 11: 오늘연락함 API + 홈 화면

**Files:**
- Create: `app/api/contact-tasks/today/route.ts`, `app/(app)/page.tsx`

- [ ] **Step 1: `app/api/contact-tasks/today/route.ts` 생성**

```typescript
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('id').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ tasks: [], summary: null })

  const today = new Date().toISOString().split('T')[0]

  const { data: tasks } = await supabase
    .from('contact_tasks')
    .select(`*, customers(id, name, phone_masked, tags), appointments(service_name, appointment_at)`)
    .eq('shop_id', shop.id)
    .eq('due_date', today)
    .eq('status', 'pending')
    .order('priority_score', { ascending: false })

  const summary = {
    total: tasks?.length ?? 0,
    reservation_reminder: tasks?.filter(t => t.task_type === 'reservation_reminder').length ?? 0,
    thank_you: tasks?.filter(t => t.task_type === 'thank_you').length ?? 0,
    review_request: tasks?.filter(t => t.task_type === 'review_request').length ?? 0,
    revisit: tasks?.filter(t => t.task_type === 'revisit').length ?? 0,
    dormant: tasks?.filter(t => t.task_type === 'dormant').length ?? 0,
  }

  return NextResponse.json({ tasks: tasks ?? [], summary, date: today })
}
```

- [ ] **Step 2: `app/(app)/page.tsx` 생성**

```typescript
'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import type { ContactTask, TodayTaskSummary } from '@/types'

const taskTypeLabel: Record<string, string> = {
  reservation_reminder: '예약 안내',
  thank_you: '방문 감사',
  review_request: '후기 요청',
  revisit: '재방문 연락',
  dormant: '휴면 고객',
}

const taskTypeColor: Record<string, string> = {
  reservation_reminder: 'bg-indigo-50 border-indigo-200',
  thank_you: 'bg-green-50 border-green-200',
  review_request: 'bg-yellow-50 border-yellow-200',
  revisit: 'bg-purple-50 border-purple-200',
  dormant: 'bg-gray-50 border-gray-200',
}

export default function HomePage() {
  const [tasks, setTasks] = useState<ContactTask[]>([])
  const [summary, setSummary] = useState<TodayTaskSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/contact-tasks/today')
      .then(r => r.json())
      .then(data => { setTasks(data.tasks); setSummary(data.summary) })
      .finally(() => setLoading(false))
  }, [])

  const today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400 text-sm">불러오는 중...</p>
    </div>
  )

  const taskTypes = ['reservation_reminder', 'thank_you', 'review_request', 'revisit', 'dormant']

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="px-4 py-5">
        <p className="text-xs text-gray-400 mb-1">{today}</p>
        <h2 className="text-xl font-bold text-gray-900">
          오늘 연락할 고객{' '}
          <span className="text-indigo-600">{summary?.total ?? 0}명</span>
        </h2>

        {summary?.total === 0 ? (
          <div className="mt-10 text-center">
            <p className="text-4xl mb-3">✅</p>
            <p className="text-gray-500 text-sm">오늘 연락할 고객이 없습니다</p>
            <Link href="/upload" className="mt-4 inline-block text-indigo-600 text-sm font-medium">
              예약 캡처 올리기 →
            </Link>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {taskTypes.map(type => {
              const count = summary?.[type as keyof TodayTaskSummary] as number ?? 0
              if (!count) return null
              return (
                <Link key={type} href={`/customers?taskType=${type}`}>
                  <Card className={`border flex items-center justify-between ${taskTypeColor[type]}`}>
                    <div>
                      <p className="font-semibold text-gray-800">{taskTypeLabel[type]}</p>
                      <p className="text-sm text-gray-500">{count}명</p>
                    </div>
                    <span className="text-gray-400 text-lg">→</span>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}

        {summary && summary.total > 0 && (
          <div className="mt-6 flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-gray-600">전체 목록</h3>
            {tasks.map(task => (
              <Link key={task.id} href={`/messages/${task.id}`}>
                <Card className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-800">{task.customers?.name}</p>
                    <p className="text-xs text-gray-400">{taskTypeLabel[task.task_type]} · {task.appointments?.service_name}</p>
                  </div>
                  <span className="text-indigo-600 text-sm font-medium">문구 만들기 →</span>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 커밋**

```bash
git add app/api/contact-tasks/ app/\(app\)/page.tsx
git commit -m "feat: add today contact tasks API and home screen"
```

---

## Task 12: 캡처 업로드 API (OCR)

**Files:**
- Create: `app/api/captures/route.ts`

- [ ] **Step 1: `app/api/captures/route.ts` 생성**

```typescript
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
  const file = formData.get('image') as File
  if (!file) return NextResponse.json({ error: '이미지 파일이 없습니다' }, { status: 400 })

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: '파일 크기는 5MB 이하여야 합니다' }, { status: 400 })
  }

  // Supabase Storage 업로드
  const fileName = `${shop.id}/${Date.now()}-${file.name}`
  const { data: uploaded, error: uploadError } = await supabase.storage
    .from('captures')
    .upload(fileName, file, { contentType: file.type })

  if (uploadError) return NextResponse.json({ error: '업로드 실패' }, { status: 500 })

  const { data: { publicUrl } } = supabase.storage.from('captures').getPublicUrl(fileName)

  // DB에 업로드 기록
  const deleteAfter = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  const { data: capture } = await supabase.from('capture_uploads').insert({
    shop_id: shop.id,
    image_url: uploaded.path,
    source_type: formData.get('source_type') as string || 'etc',
    status: 'processing',
    delete_after: deleteAfter,
  }).select().single()

  if (!capture) return NextResponse.json({ error: 'DB 저장 실패' }, { status: 500 })

  // Gemini OCR
  try {
    const arrayBuffer = await file.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    const ocrResult = await extractFromImage(base64, file.type)

    const { data: extraction } = await supabase.from('extraction_items').insert({
      capture_upload_id: capture.id,
      extracted_json: ocrResult.items[0] ?? {},
      confidence_json: ocrResult.items[0]?.confidence ?? {},
      needs_review: ocrResult.items[0]?.needs_review ?? true,
    }).select().single()

    await supabase.from('capture_uploads').update({ status: 'completed' }).eq('id', capture.id)

    return NextResponse.json({
      capture_id: capture.id,
      extraction_id: extraction?.id,
      items: ocrResult.items,
    })
  } catch (err) {
    await supabase.from('capture_uploads').update({ status: 'failed' }).eq('id', capture.id)
    return NextResponse.json({ error: 'AI 분석 실패. 수동으로 입력해주세요.' }, { status: 500 })
  }
}
```

- [ ] **Step 2: 커밋**

```bash
git add app/api/captures/route.ts
git commit -m "feat: add capture upload API with Gemini OCR"
```

---

## Task 13: OCR 확인 후 고객카드 생성 API

**Files:**
- Create: `app/api/captures/[id]/confirm/route.ts`

- [ ] **Step 1: `app/api/captures/[id]/confirm/route.ts` 생성**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateContactTasks, maskPhone } from '@/lib/tasks'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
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
    .single()

  if (existing) {
    customerId = existing.id
  } else {
    const { data: newCustomer } = await supabase.from('customers').insert({
      shop_id: shop.id,
      name: customer_name,
      phone_masked: phone ? maskPhone(phone) : null,
      tags: ['신규'],
      consent_status: 'unknown',
      memo: memo || null,
    }).select().single()
    customerId = newCustomer!.id
  }

  // 예약 생성
  const appointmentAt = appointment_time
    ? `${appointment_date}T${appointment_time}:00`
    : `${appointment_date}T09:00:00`

  const { data: appointment } = await supabase.from('appointments').insert({
    shop_id: shop.id,
    customer_id: customerId,
    service_name,
    appointment_at: appointmentAt,
    visit_completed: visit_completed || false,
    source_type: 'capture',
    memo: memo || null,
  }).select().single()

  // 연락 태스크 자동 생성
  const taskInputs = generateContactTasks({
    appointmentDate: appointment_date,
    visitCompleted: visit_completed || false,
    revisitDays: shop.default_revisit_days,
    customerId,
    shopId: shop.id,
    appointmentId: appointment!.id,
  })

  if (taskInputs.length > 0) {
    await supabase.from('contact_tasks').insert(taskInputs)
  }

  // extraction_items confirmed 업데이트
  await supabase.from('extraction_items').update({ confirmed: true }).eq('capture_upload_id', params.id)

  return NextResponse.json({
    customer_id: customerId,
    appointment_id: appointment!.id,
    created_tasks: taskInputs.length,
  })
}
```

- [ ] **Step 2: 커밋**

```bash
git add app/api/captures/
git commit -m "feat: add capture confirm API with customer card and task creation"
```

---

## Task 14: 캡처 업로드 + OCR 확인 UI

**Files:**
- Create: `app/(app)/upload/page.tsx`, `app/(app)/upload/confirm/page.tsx`, `components/capture/ImageUploader.tsx`, `components/capture/ExtractionForm.tsx`

- [ ] **Step 1: `components/capture/ImageUploader.tsx` 생성**

```typescript
'use client'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'

interface ImageUploaderProps {
  onUpload: (file: File) => void
  loading?: boolean
}

export function ImageUploader({ onUpload, loading }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  function handleFile(file: File) {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)
    onUpload(file)
  }

  return (
    <div className="flex flex-col gap-4">
      <input ref={inputRef} type="file" accept="image/*" capture="environment"
        className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />

      {preview ? (
        <div className="relative">
          <img src={preview} alt="캡처 미리보기" className="w-full rounded-2xl object-contain max-h-64 border border-gray-200" />
          {loading && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-2xl">
              <p className="text-sm text-indigo-600 font-medium animate-pulse">AI가 읽는 중...</p>
            </div>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          className="w-full h-48 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center gap-2 bg-white active:bg-gray-50">
          <span className="text-4xl">📷</span>
          <span className="text-sm text-gray-500">사진을 선택해주세요</span>
          <span className="text-xs text-gray-400">네이버 예약 · 카톡 · 장부 사진</span>
        </button>
      )}

      {preview && !loading && (
        <Button variant="ghost" onClick={() => { setPreview(null); if (inputRef.current) inputRef.current.value = '' }}>
          다른 사진 선택
        </Button>
      )}
    </div>
  )
}
```

- [ ] **Step 2: `app/(app)/upload/page.tsx` 생성**

```typescript
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { ImageUploader } from '@/components/capture/ImageUploader'

const SOURCE_TYPES = [
  { value: 'naver_reservation', label: '네이버 예약' },
  { value: 'kakao', label: '카톡 예약' },
  { value: 'ledger', label: '장부 사진' },
  { value: 'etc', label: '기타' },
]

export default function UploadPage() {
  const router = useRouter()
  const [sourceType, setSourceType] = useState('naver_reservation')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleUpload(file: File) {
    setLoading(true)
    setError('')

    const formData = new FormData()
    formData.append('image', file)
    formData.append('source_type', sourceType)

    const res = await fetch('/api/captures', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok) { setError(data.error || '업로드 실패'); setLoading(false); return }

    router.push(`/upload/confirm?captureId=${data.capture_id}&extractionId=${data.extraction_id}&items=${encodeURIComponent(JSON.stringify(data.items))}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="캡처 업로드" back />
      <div className="px-4 py-6 flex flex-col gap-5">
        <Card>
          <p className="text-sm font-medium text-gray-700 mb-3">캡처 유형</p>
          <div className="grid grid-cols-2 gap-2">
            {SOURCE_TYPES.map(({ value, label }) => (
              <button key={value} type="button" onClick={() => setSourceType(value)}
                className={`py-2 rounded-xl text-sm font-medium border transition ${sourceType === value ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}>
                {label}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <ImageUploader onUpload={handleUpload} loading={loading} />
        </Card>

        {error && (
          <Card className="bg-red-50 border border-red-200">
            <p className="text-sm text-red-600">{error}</p>
          </Card>
        )}

        <div className="text-xs text-gray-400 text-center">
          원본 캡처는 24시간 후 자동으로 삭제됩니다
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: `app/(app)/upload/confirm/page.tsx` 생성**

```typescript
'use client'
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

function ConfirmForm() {
  const router = useRouter()
  const params = useSearchParams()
  const captureId = params.get('captureId')
  const items = JSON.parse(decodeURIComponent(params.get('items') || '[]'))
  const item = items[0] || {}
  const confidence = item.confidence || {}

  const [form, setForm] = useState({
    customer_name: item.customer_name || '',
    phone: item.phone || '',
    appointment_date: item.appointment_date || '',
    appointment_time: item.appointment_time || '',
    service_name: item.service_name || '',
    memo: item.memo || '',
    visit_completed: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isLowConf = (field: string) => (confidence[field] ?? 1) < 0.7

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch(`/api/captures/${captureId}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setLoading(false); return }
    router.push(`/?saved=1`)
  }

  return (
    <form onSubmit={handleSave} className="px-4 py-6 flex flex-col gap-4">
      <Card className="bg-indigo-50 border border-indigo-100">
        <p className="text-sm text-indigo-700 font-medium">AI가 이렇게 읽었어요</p>
        <p className="text-xs text-indigo-500 mt-0.5">노란색 항목은 확인이 필요합니다</p>
      </Card>

      <Input label="고객명 *" value={form.customer_name} warning={isLowConf('customer_name')}
        onChange={e => setForm(p => ({ ...p, customer_name: e.target.value }))} required />
      <Input label="연락처" value={form.phone}
        onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="010-0000-0000" />
      <Input label="예약일 *" type="date" value={form.appointment_date} warning={isLowConf('appointment_date')}
        onChange={e => setForm(p => ({ ...p, appointment_date: e.target.value }))} required />
      <Input label="예약 시간" type="time" value={form.appointment_time} warning={isLowConf('appointment_time')}
        onChange={e => setForm(p => ({ ...p, appointment_time: e.target.value }))} />
      <Input label="서비스명 *" value={form.service_name} warning={isLowConf('service_name')}
        onChange={e => setForm(p => ({ ...p, service_name: e.target.value }))} required />
      <Input label="메모" value={form.memo}
        onChange={e => setForm(p => ({ ...p, memo: e.target.value }))} placeholder="특이사항" />

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={form.visit_completed}
          onChange={e => setForm(p => ({ ...p, visit_completed: e.target.checked }))}
          className="w-4 h-4 accent-indigo-600" />
        이미 방문 완료된 예약입니다
      </label>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <Button type="submit" disabled={loading} fullWidth size="lg">
        {loading ? '저장 중...' : '저장하고 연락 태스크 만들기'}
      </Button>
      <Button type="button" variant="ghost" fullWidth onClick={() => router.back()}>
        다시 올리기
      </Button>
    </form>
  )
}

export default function ConfirmPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="AI 추출 결과 확인" back />
      <Suspense fallback={<div className="p-8 text-center text-gray-400">로딩 중...</div>}>
        <ConfirmForm />
      </Suspense>
    </div>
  )
}
```

- [ ] **Step 4: 커밋**

```bash
git add app/\(app\)/upload/ components/capture/
git commit -m "feat: add capture upload and OCR confirm UI"
```

---

## Task 15: 메시지 생성 API + UI

**Files:**
- Create: `app/api/messages/route.ts`, `app/(app)/messages/[taskId]/page.tsx`, `components/messages/MessageCard.tsx`

- [ ] **Step 1: `app/api/messages/route.ts` 생성**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateMessage } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { task_id, tone } = await request.json()

  const { data: shop } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const { data: task } = await supabase
    .from('contact_tasks')
    .select(`*, customers(*), appointments(*)`)
    .eq('id', task_id)
    .single()

  if (!task) return NextResponse.json({ error: '태스크 없음' }, { status: 404 })

  const result = await generateMessage({
    shopName: shop.name,
    shopType: shop.shop_type,
    ownerTone: shop.default_tone,
    signature: shop.signature || '',
    bannedWords: shop.banned_words || [],
    customerName: task.customers.name,
    lastVisitDate: task.appointments?.appointment_at?.split('T')[0] || '',
    appointmentDate: task.appointments?.appointment_at?.split('T')[0],
    serviceName: task.appointments?.service_name || '',
    memo: task.appointments?.memo || '',
    messageType: task.task_type,
    tone,
  })

  const { data: msg } = await supabase.from('generated_messages').insert({
    contact_task_id: task_id,
    customer_id: task.customer_id,
    message_type: result.message_type,
    message_text: result.message_text,
    is_marketing_risk: result.is_marketing_risk,
    risk_notice: result.risk_notice || null,
    tone: result.tone,
  }).select().single()

  return NextResponse.json({ ...result, message_id: msg?.id })
}
```

- [ ] **Step 2: `components/messages/MessageCard.tsx` 생성**

```typescript
'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

interface MessageCardProps {
  messageId?: string
  messageText: string
  isMarketingRisk?: boolean
  riskNotice?: string
  taskId: string
  onDone: () => void
}

export function MessageCard({ messageId, messageText, isMarketingRisk, riskNotice, taskId, onDone }: MessageCardProps) {
  const [copied, setCopied] = useState(false)
  const [done, setDone] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(messageText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ text: messageText })
    } else {
      await handleCopy()
    }
  }

  async function handleDone() {
    if (messageId) {
      await fetch('/api/messages/done', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_id: messageId, task_id: taskId, send_method: 'copy' }),
      })
    }
    setDone(true)
    onDone()
  }

  return (
    <div className="flex flex-col gap-3">
      {isMarketingRisk && riskNotice && (
        <Card className="bg-yellow-50 border border-yellow-200">
          <p className="text-xs text-yellow-700">⚠️ {riskNotice}</p>
        </Card>
      )}

      <Card className="bg-white border border-gray-100">
        <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{messageText}</p>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={handleCopy} variant={copied ? 'secondary' : 'primary'}>
          {copied ? '✓ 복사됨' : '📋 복사'}
        </Button>
        <Button onClick={handleShare} variant="secondary">공유하기</Button>
      </div>

      {!done ? (
        <Button onClick={handleDone} variant="ghost" fullWidth>
          ✓ 발송 완료
        </Button>
      ) : (
        <p className="text-center text-sm text-green-600 font-medium">✓ 완료 처리되었습니다</p>
      )}
    </div>
  )
}
```

- [ ] **Step 3: `app/(app)/messages/[taskId]/page.tsx` 생성**

```typescript
'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { MessageCard } from '@/components/messages/MessageCard'
import type { ContactTask } from '@/types'

const tones = ['기본', '친근하게', '담백하게', '정중하게', '짧게']

const taskTypeLabel: Record<string, string> = {
  reservation_reminder: '예약 안내', thank_you: '방문 감사',
  review_request: '후기 요청', revisit: '재방문 연락', dormant: '휴면 고객 연락',
}

export default function MessagePage() {
  const { taskId } = useParams<{ taskId: string }>()
  const router = useRouter()
  const [task, setTask] = useState<ContactTask | null>(null)
  const [tone, setTone] = useState('기본')
  const [result, setResult] = useState<{ message_text: string; is_marketing_risk: boolean; risk_notice: string; message_id?: string } | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch(`/api/contact-tasks/today`)
      .then(r => r.json())
      .then(data => {
        const found = data.tasks?.find((t: ContactTask) => t.id === taskId)
        if (found) setTask(found)
      })
  }, [taskId])

  async function handleGenerate() {
    setLoading(true)
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, tone }),
    })
    const data = await res.json()
    setResult(data)
    setLoading(false)
  }

  if (!task) return <div className="p-8 text-center text-gray-400">불러오는 중...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title={taskTypeLabel[task.task_type] || '메시지 생성'} back />
      <div className="px-4 py-6 flex flex-col gap-5">
        <Card>
          <p className="font-semibold text-gray-800">{task.customers?.name}님</p>
          <p className="text-sm text-gray-500">{task.appointments?.service_name} · {task.appointments?.appointment_at?.split('T')[0]}</p>
        </Card>

        <div>
          <p className="text-sm font-medium text-gray-600 mb-2">말투 선택</p>
          <div className="flex gap-2 flex-wrap">
            {tones.map(t => (
              <button key={t} onClick={() => setTone(t)}
                className={`px-3 py-1.5 rounded-full text-sm border transition ${tone === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {!result ? (
          <Button onClick={handleGenerate} disabled={loading} fullWidth size="lg">
            {loading ? 'AI가 문구 작성 중...' : '문구 만들기'}
          </Button>
        ) : (
          <>
            <MessageCard
              messageId={result.message_id}
              messageText={result.message_text}
              isMarketingRisk={result.is_marketing_risk}
              riskNotice={result.risk_notice}
              taskId={taskId}
              onDone={() => router.push('/')}
            />
            <Button variant="ghost" fullWidth onClick={() => { setResult(null); handleGenerate() }}>
              다시 생성
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: `app/api/messages/done/route.ts` 생성 (발송 완료 처리)**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { message_id, task_id, send_method } = await request.json()

  await supabase.from('send_logs').insert({ generated_message_id: message_id, send_method, status: 'done' })
  await supabase.from('contact_tasks').update({ status: 'done', completed_at: new Date().toISOString() }).eq('id', task_id)

  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 5: 커밋**

```bash
git add app/api/messages/ app/\(app\)/messages/ components/messages/
git commit -m "feat: add message generation API and UI with tone selection"
```

---

## Task 16: 고객 목록 + 수동 등록

**Files:**
- Create: `app/api/customers/route.ts`, `app/(app)/customers/page.tsx`, `app/(app)/customers/new/page.tsx`, `app/(app)/customers/[id]/page.tsx`

- [ ] **Step 1: `app/api/customers/route.ts` 생성**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { maskPhone } from '@/lib/tasks'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('id').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ customers: [] })

  const { data } = await supabase
    .from('customers')
    .select(`*, appointments(service_name, appointment_at, visit_completed)`)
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

  const { data: customer } = await supabase.from('customers').insert({
    shop_id: shop.id,
    name,
    phone_masked: phone ? maskPhone(phone) : null,
    tags: ['신규'],
    consent_status: 'unknown',
    memo: memo || null,
  }).select().single()

  if (service_name && appointment_date) {
    const appointmentAt = appointment_time ? `${appointment_date}T${appointment_time}:00` : `${appointment_date}T09:00:00`
    const { data: appt } = await supabase.from('appointments').insert({
      shop_id: shop.id,
      customer_id: customer!.id,
      service_name,
      appointment_at: appointmentAt,
      visit_completed: visit_completed || false,
      source_type: 'manual',
      memo: memo || null,
    }).select().single()

    const { generateContactTasks } = await import('@/lib/tasks')
    const taskInputs = generateContactTasks({
      appointmentDate: appointment_date,
      visitCompleted: visit_completed || false,
      revisitDays: shop.default_revisit_days,
      customerId: customer!.id,
      shopId: shop.id,
      appointmentId: appt!.id,
    })
    if (taskInputs.length > 0) await supabase.from('contact_tasks').insert(taskInputs)
  }

  return NextResponse.json({ customer_id: customer!.id })
}
```

- [ ] **Step 2: `app/(app)/customers/page.tsx` 생성**

```typescript
'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import type { Customer } from '@/types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/customers').then(r => r.json()).then(d => setCustomers(d.customers)).finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="고객 목록" rightHref="/customers/new" rightLabel="+ 추가" />
      <div className="px-4 py-4 flex flex-col gap-3">
        {loading ? <p className="text-center text-gray-400 text-sm py-8">불러오는 중...</p> : customers.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-400 text-sm">등록된 고객이 없습니다</p>
            <Link href="/upload" className="mt-3 inline-block text-indigo-600 text-sm font-medium">캡처 업로드하기 →</Link>
          </div>
        ) : customers.map(c => (
          <Link key={c.id} href={`/customers/${c.id}`}>
            <Card className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-800">{c.name}</p>
                <p className="text-xs text-gray-400">{c.phone_masked || '연락처 없음'}</p>
                <div className="flex gap-1 mt-1">
                  {c.tags?.map(tag => <Badge key={tag} label={tag} color="indigo" />)}
                </div>
              </div>
              <span className="text-gray-300">›</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: `app/(app)/customers/new/page.tsx` 생성**

```typescript
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export default function NewCustomerPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', phone: '', service_name: '', appointment_date: '', appointment_time: '', memo: '', visit_completed: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setLoading(false); return }
    router.push('/customers')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="고객 직접 등록" back />
      <form onSubmit={handleSave} className="px-4 py-6 flex flex-col gap-4">
        <Input label="고객명 *" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required placeholder="김민지" />
        <Input label="연락처" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="010-0000-0000" />
        <Input label="서비스명" value={form.service_name} onChange={e => setForm(p => ({ ...p, service_name: e.target.value }))} placeholder="젤네일" />
        <Input label="예약일/방문일" type="date" value={form.appointment_date} onChange={e => setForm(p => ({ ...p, appointment_date: e.target.value }))} />
        <Input label="시간" type="time" value={form.appointment_time} onChange={e => setForm(p => ({ ...p, appointment_time: e.target.value }))} />
        <Input label="메모" value={form.memo} onChange={e => setForm(p => ({ ...p, memo: e.target.value }))} placeholder="특이사항" />
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={form.visit_completed} onChange={e => setForm(p => ({ ...p, visit_completed: e.target.checked }))} className="w-4 h-4 accent-indigo-600" />
          이미 방문 완료된 예약
        </label>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <Button type="submit" disabled={loading} fullWidth size="lg">{loading ? '저장 중...' : '저장하기'}</Button>
      </form>
    </div>
  )
}
```

- [ ] **Step 4: `app/(app)/customers/[id]/page.tsx` 생성**

```typescript
'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { Customer, Appointment } from '@/types'

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    supabase.from('customers').select('*').eq('id', id).single().then(({ data }) => setCustomer(data))
    supabase.from('appointments').select('*').eq('customer_id', id).order('appointment_at', { ascending: false }).then(({ data }) => setAppointments(data ?? []))
  }, [id])

  async function handleDelete() {
    if (!confirm(`${customer?.name}님을 삭제하시겠어요?`)) return
    setDeleting(true)
    await supabase.from('customers').update({ deleted_at: new Date().toISOString() }).eq('id', id)
    router.push('/customers')
  }

  if (!customer) return <div className="p-8 text-center text-gray-400">불러오는 중...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="고객 카드" back />
      <div className="px-4 py-6 flex flex-col gap-4">
        <Card>
          <h2 className="text-lg font-bold text-gray-800">{customer.name}</h2>
          <p className="text-sm text-gray-500">{customer.phone_masked || '연락처 없음'}</p>
          <div className="flex gap-1 mt-2">{customer.tags?.map(t => <Badge key={t} label={t} />)}</div>
          {customer.memo && <p className="mt-2 text-sm text-gray-600 bg-gray-50 rounded-lg p-2">{customer.memo}</p>}
        </Card>

        <div>
          <h3 className="text-sm font-semibold text-gray-600 mb-2">방문 기록</h3>
          {appointments.length === 0 ? <p className="text-sm text-gray-400">방문 기록이 없습니다</p> : appointments.map(a => (
            <Card key={a.id} className="mb-2">
              <p className="text-sm font-medium text-gray-800">{a.service_name}</p>
              <p className="text-xs text-gray-400">{a.appointment_at?.split('T')[0]} {a.visit_completed ? '· 방문완료' : ''}</p>
            </Card>
          ))}
        </div>

        <Button variant="danger" fullWidth onClick={handleDelete} disabled={deleting}>
          {deleting ? '삭제 중...' : '고객 삭제'}
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: 커밋**

```bash
git add app/api/customers/ app/\(app\)/customers/
git commit -m "feat: add customer list, detail, and manual registration"
```

---

## Task 17: 리뷰 답글 API + UI

**Files:**
- Create: `app/api/reviews/reply/route.ts`, `app/(app)/reviews/page.tsx`

- [ ] **Step 1: `app/api/reviews/reply/route.ts` 생성**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateReviewReply } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: shop } = await supabase.from('shops').select('*').eq('user_id', user.id).single()
  if (!shop) return NextResponse.json({ error: '매장 없음' }, { status: 400 })

  const { review_text, rating } = await request.json()
  if (!review_text) return NextResponse.json({ error: '리뷰 내용을 입력해주세요' }, { status: 400 })

  const result = await generateReviewReply({
    shopName: shop.name,
    shopType: shop.shop_type,
    ownerTone: shop.default_tone,
    signature: shop.signature || '',
    bannedWords: shop.banned_words || [],
    reviewText: review_text,
    rating,
  })

  const { data: review } = await supabase.from('reviews').insert({
    shop_id: shop.id,
    review_text,
    rating: rating || null,
    sentiment: result.sentiment,
    risk_level: result.risk_level,
  }).select().single()

  await supabase.from('review_replies').insert({
    review_id: review!.id,
    reply_text: result.reply_text,
    status: 'draft',
  })

  return NextResponse.json(result)
}
```

- [ ] **Step 2: `app/(app)/reviews/page.tsx` 생성**

```typescript
'use client'
import { useState } from 'react'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

const riskColors: Record<string, 'green' | 'yellow' | 'red'> = { low: 'green', medium: 'yellow', high: 'red' }
const riskLabels: Record<string, string> = { low: '낮음', medium: '주의', high: '위험' }
const sentimentLabels: Record<string, string> = { positive: '긍정', neutral: '중립', negative: '부정' }

export default function ReviewsPage() {
  const [reviewText, setReviewText] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/reviews/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ review_text: reviewText, rating }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setLoading(false); return }
    setResult(data)
    setLoading(false)
  }

  async function handleCopy(text: string) {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="리뷰 답글 생성" />
      <div className="px-4 py-6 flex flex-col gap-5">
        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">별점</label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(n => (
                <button key={n} type="button" onClick={() => setRating(n)}
                  className={`w-10 h-10 rounded-xl border text-sm font-medium transition ${rating === n ? 'bg-yellow-400 text-white border-yellow-400' : 'bg-white text-gray-400 border-gray-200'}`}>
                  {n}★
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">리뷰 내용 *</label>
            <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} required rows={4}
              placeholder="고객이 남긴 리뷰를 붙여넣어 주세요"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={loading || !reviewText} fullWidth size="lg">
            {loading ? 'AI 답글 작성 중...' : '답글 초안 만들기'}
          </Button>
        </form>

        {result && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Badge label={`감정: ${sentimentLabels[result.sentiment]}`} color={result.sentiment === 'positive' ? 'green' : result.sentiment === 'negative' ? 'red' : 'gray'} />
              <Badge label={`위험도: ${riskLabels[result.risk_level]}`} color={riskColors[result.risk_level]} />
            </div>

            {result.risk_level === 'high' && (
              <Card className="bg-red-50 border border-red-200">
                <p className="text-xs text-red-600 font-medium">⚠️ 부정 리뷰 주의</p>
                <p className="text-xs text-red-500 mt-1">{result.internal_note}</p>
              </Card>
            )}

            <Card>
              <p className="text-xs text-gray-400 mb-2">추천 답글</p>
              <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{result.reply_text}</p>
            </Card>

            <Button onClick={() => handleCopy(result.reply_text)} variant={copied ? 'secondary' : 'primary'} fullWidth>
              {copied ? '✓ 복사됨' : '📋 답글 복사'}
            </Button>

            {result.alternative_reply && (
              <Card className="border-dashed">
                <p className="text-xs text-gray-400 mb-2">대안 답글</p>
                <p className="text-sm text-gray-700 leading-relaxed">{result.alternative_reply}</p>
                <Button onClick={() => handleCopy(result.alternative_reply)} variant="ghost" className="mt-2 w-full">복사</Button>
              </Card>
            )}

            <Button variant="ghost" fullWidth onClick={() => { setResult(null); setReviewText(''); setRating(null) }}>
              새 리뷰 작성
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 커밋**

```bash
git add app/api/reviews/ app/\(app\)/reviews/
git commit -m "feat: add review reply generation API and UI"
```

---

## Task 18: 빌드 검증 + Vercel 배포

**Files:**
- Modify: `next.config.ts`

- [ ] **Step 1: 전체 테스트 실행**

```bash
npx vitest run
```

Expected: 모든 테스트 PASS

- [ ] **Step 2: TypeScript 타입 검사**

```bash
npx tsc --noEmit
```

Expected: 에러 없음 (있으면 수정)

- [ ] **Step 3: 빌드 테스트**

```bash
npm run build
```

Expected: 성공. 에러 발생 시 메시지 확인 후 수정.

- [ ] **Step 4: 로컬 실행 확인**

```bash
npm run dev
```

브라우저에서 http://localhost:3000 접속 → 회원가입 → 매장 설정 → 캡처 업로드 순서로 수동 테스트

- [ ] **Step 5: Vercel 배포**

```bash
npx vercel --prod
```

프롬프트에서:
- Set up and deploy: Y
- Which scope: 본인 계정 선택
- Link to existing project: N
- Project name: vibe-alarmsecretary (또는 원하는 이름)
- Directory: ./

- [ ] **Step 6: Vercel 환경변수 설정**

Vercel 대시보드 → 프로젝트 → Settings → Environment Variables에서 아래 4개 추가:
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY
```

설정 후 Vercel에서 Redeploy 실행

- [ ] **Step 7: Supabase Auth 콜백 URL 설정**

Supabase 대시보드 → Authentication → URL Configuration:
- Site URL: https://your-project.vercel.app
- Redirect URLs: https://your-project.vercel.app/**

- [ ] **Step 8: 최종 커밋**

```bash
git add .
git commit -m "feat: complete MVP - alarm secretary web app"
```

---

## Self-Review

**스펙 커버리지 체크:**
- [x] 회원가입/로그인 (Task 9)
- [x] 매장 프로필 등록 (Task 10)
- [x] 캡처 업로드 + OCR (Task 12, 13, 14)
- [x] AI 추출 결과 확인·수정 (Task 14)
- [x] 고객 카드 자동/수동 등록 (Task 13, 16)
- [x] 오늘연락함 화면 (Task 11)
- [x] 예약 안내/감사/후기요청/재방문/휴면 문구 생성 (Task 15)
- [x] 복사/공유 버튼 (Task 15)
- [x] 발송 완료 체크 (Task 15)
- [x] 리뷰 답글 생성 (Task 17)
- [x] 고객 삭제 (Task 16)
- [x] 연락처 마스킹 (Task 5)
- [x] RLS 개인정보 분리 (Task 3)
- [x] Vercel 배포 (Task 18)

**타입 일관성:** `ContactTask`, `Customer`, `Appointment` 타입이 Task 2에서 정의되고 이후 모든 태스크에서 동일하게 사용됨. ✅
