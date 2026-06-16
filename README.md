# 오늘연락 AI

1인샵 원장님을 위한 AI 연락비서 MVP입니다. 예약 캡처를 업로드하면 OCR로 고객/예약 정보를 추출하고, 오늘 연락할 고객 목록과 예약 안내, 방문 감사, 후기 요청, 재방문, 휴면 고객 메시지 초안을 생성합니다.

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase Auth, Database, Storage
- Google Gemini 2.0 Flash
- Vitest

## Setup

```bash
npm install
```

`.env.example`을 참고해 `.env.local`을 설정합니다.

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

Supabase에서는 `supabase/schema.sql`을 SQL Editor에서 실행하고, private Storage bucket `captures`를 생성해야 합니다.

## Development

```bash
npm run dev
```

기본 주소는 [http://localhost:3000](http://localhost:3000)입니다. 환경변수가 아직 실제 값이 아니면 로그인 화면은 열리지만 보호 API는 `503`으로 설정 필요 메시지를 반환합니다.

환경 상태 확인:

```bash
curl http://localhost:3000/api/health
```

## Verification

```bash
npm run verify
```

개별 실행:

```bash
npm run lint
npm run typecheck
npm run test:run
npm run build
```

## Deployment

Vercel 프로젝트에 다음 환경변수를 production, preview에 설정합니다.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

배포 후 Supabase Auth URL 설정도 업데이트합니다.

- Site URL: `https://your-project.vercel.app`
- Redirect URLs: `https://your-project.vercel.app/**`

Production 배포:

```bash
npx vercel --prod
```
