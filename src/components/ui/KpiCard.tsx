import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Card } from './Card'

export type KpiTone = 'brand' | 'dark' | 'warning' | 'danger'

interface KpiCardProps {
  label: string
  icon: ReactNode
  value: ReactNode
  prefix?: string
  unit?: string
  caption?: ReactNode
  tone?: KpiTone
  highlight?: boolean
}

const iconTones: Record<KpiTone, string> = {
  brand: 'bg-brand-100 text-brand-ink',
  dark: 'bg-dark-950 text-white',
  warning: 'bg-warning-50 text-[#8a5a00]',
  danger: 'bg-danger-50 text-danger',
}
const captionTones: Record<KpiTone, string> = {
  brand: 'text-brand-ink',
  dark: 'text-ink',
  warning: 'text-[#8a5a00]',
  danger: 'text-danger',
}

export function KpiCard({ label, icon, value, prefix, unit, caption, tone = 'brand', highlight }: KpiCardProps) {
  return (
    <Card
      hover
      className={cn('flex min-w-0 flex-col gap-3 p-5', highlight && tone === 'warning' && 'border-warning/40 bg-warning-50/70')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</span>
        <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full', iconTones[tone])} aria-hidden>
          {icon}
        </span>
      </div>
      <div className="flex items-baseline gap-1 text-[32px] leading-none font-semibold tracking-[-0.02em] text-ink">
        {prefix && <span className="text-lg font-medium text-muted">{prefix}</span>}
        <span className="truncate">{value}</span>
        {unit && <span className="text-base font-light text-muted">{unit}</span>}
      </div>
      {caption && <div className={cn('text-xs font-semibold', captionTones[tone])}>{caption}</div>}
    </Card>
  )
}

export function KpiRow({ children, cols = 4 }: { children: ReactNode; cols?: 4 | 5 }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2', cols === 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4')}>{children}</div>
  )
}
