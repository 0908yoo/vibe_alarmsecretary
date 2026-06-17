'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from '@/components/ui/Icons'

const navItems = [
  { href: '/', label: '오늘', icon: 'inbox' },
  { href: '/upload', label: '캡처', icon: 'upload' },
  { href: '/customers', label: '고객', icon: 'customers' },
  { href: '/reviews', label: '리뷰', icon: 'review' },
  { href: '/settings', label: '설정', icon: 'settings' },
] as const

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-1/2 z-10 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur">
      <div className="flex">
        {navItems.map(({ href, label, icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                active ? 'text-teal-800' : 'text-slate-400'
              }`}
            >
              <Icon name={icon} className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
