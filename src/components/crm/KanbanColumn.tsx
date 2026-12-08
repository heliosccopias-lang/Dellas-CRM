import { useDroppable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import { cn, formatBRL } from '../../lib/utils'

export function KanbanColumn({ id, label, color, count, total, children, empty }: { id: string; label: string; color: string; count: number; total: number; children: ReactNode; empty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <section
      ref={setNodeRef}
      aria-label={`Coluna ${label}`}
      className={cn(
        'flex w-[290px] shrink-0 flex-col gap-3 rounded-[24px] border bg-surface p-3 backdrop-blur-[12px] transition',
        isOver ? 'border-brand bg-brand-50/70' : 'border-line/70',
      )}
    >
      <header className="flex items-center justify-between gap-2 px-2 pt-1">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />
          <h3 className="text-sm font-semibold text-ink">{label}</h3>
          <span className="rounded-full bg-surface-muted px-2 py-px text-[11px] font-bold text-muted">{count}</span>
        </div>
        <span className="text-xs font-bold text-money">{formatBRL(total)}/mês</span>
      </header>
      <div className="flex min-h-[140px] flex-col gap-3">
        {children}
        {empty && (
          <div className="hatch-soft flex flex-1 items-center justify-center rounded-[18px] border border-dashed border-brand-300 p-6 text-center">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted">Arraste uma oportunidade para cá</span>
          </div>
        )}
      </div>
    </section>
  )
}
