import { NextResponse } from 'next/server'

function hasHttpUrl(value: string | undefined) {
  if (!value || value === 'your_supabase_url') return false

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function hasConfiguredValue(value: string | undefined, placeholder: string) {
  return Boolean(value && value !== placeholder)
}

export async function GET() {
  const supabaseUrlConfigured = hasHttpUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const supabaseAnonKeyConfigured = hasConfiguredValue(
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    'your_supabase_anon_key'
  )
  const geminiConfigured = hasConfiguredValue(process.env.GEMINI_API_KEY, 'your_gemini_api_key')

  return NextResponse.json({
    ok: supabaseUrlConfigured && supabaseAnonKeyConfigured && geminiConfigured,
    service: 'vibe_alarmsecretary',
    env: {
      supabase_url: supabaseUrlConfigured,
      supabase_anon_key: supabaseAnonKeyConfigured,
      gemini_api_key: geminiConfigured,
    },
  })
}
