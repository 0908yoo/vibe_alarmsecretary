import { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  warning?: boolean
}

export function Input({ label, error, warning, className = '', ...props }: InputProps) {
  const borderClass = error
    ? 'border-red-400 focus:ring-red-200'
    : warning
    ? 'border-amber-400 focus:ring-amber-200'
    : 'border-slate-200 focus:ring-teal-200'
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-semibold text-slate-700">{label}</label>}
      <input
        className={`w-full rounded-lg border bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${borderClass} ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      {warning && !error && <p className="text-xs font-medium text-amber-700">확인이 필요한 항목입니다</p>}
    </div>
  )
}
