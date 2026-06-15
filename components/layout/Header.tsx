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
