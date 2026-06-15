import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '오늘연락 AI — 원장님 알림비서',
  description: '예약 캡처 한 장이면, 오늘 연락할 고객과 보낼 문구가 정리됩니다.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className={`${inter.className} bg-gray-50 antialiased`}>{children}</body>
    </html>
  )
}
