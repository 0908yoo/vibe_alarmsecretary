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
