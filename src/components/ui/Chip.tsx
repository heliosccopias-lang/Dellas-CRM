import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  icon?: ReactNode
}

/** Chip/pill clicável (filtros, sugestões). */
export function Chip({ active, icon, className, children, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition duration-150',
        active ? 'border-brand bg-brand text-on-brand' : 'border-line bg-white text-body hover:border-brand-300 hover:text-brand-ink',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

/** Pill estática (não clicável) com bolinha de cor opcional. */
export function Pill({ color, children, className }: { color?: string; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-body', className)}>
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />}
      {children}
    </span>
  )
}
