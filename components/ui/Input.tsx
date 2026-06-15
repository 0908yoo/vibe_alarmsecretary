import { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  warning?: boolean
}

export function Input({ label, error, warning, className = '', ...props }: InputProps) {
  const borderClass = error
    ? 'border-red-400 focus:ring-red-300'
    : warning
    ? 'border-yellow-400 focus:ring-yellow-300'
    : 'border-gray-200 focus:ring-indigo-300'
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
