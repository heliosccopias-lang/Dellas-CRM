import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export function EmptyState({ title, description, action, className, compact }: { title: string; description?: string; action?: ReactNode; className?: string; compact?: boolean }) {
  return (
    <div
      className={cn(
        'hatch-soft flex flex-col items-center justify-center rounded-[18px] border border-dashed border-brand-300 bg-white/60 text-center',
        compact ? 'gap-1 px-3 py-6' : 'gap-2 px-6 py-12',
        className,
      )}
    >
      <p className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink">{title}</p>
      {description && <p className="max-w-sm rounded-full bg-white/80 px-3 text-xs text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
