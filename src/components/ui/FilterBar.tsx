import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { cn } from '../../lib/utils'

export function SearchInput({ value, onChange, placeholder, className, label }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string; label?: string }) {
  return (
    <label className={cn('relative flex min-w-0 flex-1 items-center', className)}>
      <span className="sr-only">{label ?? placeholder}</span>
      <Search size={16} className="pointer-events-none absolute left-4 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:border-brand-300 focus:outline-none"
      />
    </label>
  )
}

export function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }> }) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 appearance-none rounded-full border border-line bg-surface-muted pr-9 pl-4 text-sm font-semibold text-ink focus:border-brand-300 focus:outline-none"
      >
        <option value="">{label}: todos</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3.5 text-xs text-muted" aria-hidden>
        ▾
      </span>
    </label>
  )
}

export function FilterBar({ children, info }: { children: ReactNode; info?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {info && <div className="text-xs text-muted">{info}</div>}
    </div>
  )
}
