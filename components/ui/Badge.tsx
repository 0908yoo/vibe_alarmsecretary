interface BadgeProps {
  label: string
  color?: 'yellow' | 'red' | 'green' | 'gray' | 'teal' | 'blue' | 'orange'
}

const colors = {
  yellow: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700',
  green: 'bg-emerald-100 text-emerald-800',
  gray: 'bg-slate-100 text-slate-700',
  teal: 'bg-teal-100 text-teal-800',
  blue: 'bg-sky-100 text-sky-800',
  orange: 'bg-orange-100 text-orange-800',
}

export function Badge({ label, color = 'teal' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${colors[color]}`}>
      {label}
    </span>
  )
}
