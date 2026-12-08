import type { ReactNode } from 'react'
import { Card } from '../ui'

export function PageHeader({ badge, aux = 'Grande ABC & São Paulo', title, subtitle, actions }: { badge: string; aux?: string; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-5 p-6 md:flex-row md:items-end md:justify-between md:p-7">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-dark-950 px-3 py-1 text-[10.5px] font-bold tracking-[0.1em] text-white uppercase">{badge}</span>
          {aux && <span className="text-xs font-semibold text-muted">• {aux}</span>}
        </div>
        <h1 className="mt-3 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink md:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </Card>
  )
}
