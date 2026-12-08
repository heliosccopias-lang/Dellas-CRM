import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  inner?: boolean
  hover?: boolean
}

export function Card({ inner, hover, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        inner
          ? 'rounded-[18px] bg-surface-muted'
          : 'rounded-[24px] border border-line/70 bg-surface shadow-[var(--shadow-soft)] backdrop-blur-[12px]',
        hover && 'transition duration-200 hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(17,17,17,0.08)]',
        className,
      )}
      {...rest}
    />
  )
}

export function CardHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
