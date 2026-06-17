import { BottomNav } from '@/components/layout/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#e8f0ed]">
      <div className="mx-auto min-h-screen max-w-md bg-[#f4f8f6] shadow-sm">
        <main className="min-h-screen pb-24">{children}</main>
        <BottomNav />
      </div>
    </div>
  )
}
