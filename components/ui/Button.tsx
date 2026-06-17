import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
}

const variants = {
  primary: 'bg-teal-800 text-white hover:bg-teal-900 active:bg-teal-950 shadow-sm',
  secondary: 'bg-slate-100 text-slate-800 hover:bg-slate-200 active:bg-slate-300',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  accent: 'bg-orange-600 text-white hover:bg-orange-700 active:bg-orange-800 shadow-sm',
  outline: 'bg-white text-teal-800 border border-teal-200 hover:bg-teal-50',
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm min-h-8',
  md: 'px-4 py-2.5 text-sm min-h-10',
  lg: 'px-6 py-3 text-base min-h-12',
}

export function Button({ variant = 'primary', size = 'md', fullWidth, className = '', children, disabled, ...props }: ButtonProps) {
  return (
    <button
      className={`
        ${variants[variant]} ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
