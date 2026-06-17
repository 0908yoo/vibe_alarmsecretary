import Link from 'next/link'
import { Icon } from '@/components/ui/Icons'

interface HeaderProps {
  title?: string
  back?: boolean
  rightHref?: string
  rightLabel?: string
}

export function Header({ title = '오늘연락 AI', back, rightHref, rightLabel }: HeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
      {back ? (
        <Link href="/" className="inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-slate-600">
          <Icon name="arrow-left" className="h-4 w-4" />
          뒤로
        </Link>
      ) : (
        <span className="text-base font-bold text-teal-800">오늘연락 AI</span>
      )}
      <h1 className="absolute left-1/2 max-w-40 -translate-x-1/2 truncate text-sm font-bold text-slate-800">{title}</h1>
      {rightHref ? (
        <Link href={rightHref} className="inline-flex min-h-8 items-center gap-1 text-sm font-bold text-teal-800">
          {rightLabel?.startsWith('+') && <Icon name="plus" className="h-4 w-4" />}
          {rightLabel?.replace('+ ', '')}
        </Link>
      ) : (
        <div className="w-12" />
      )}
    </header>
  )
}
