import { cn } from '../../lib/utils'

/** Barra de progresso/capacidade com fundo hachurado. Acima de 100% fica em alerta. */
export function HatchBar({ value, max = 100, className, label }: { value: number; max?: number; className?: string; label?: string }) {
  const ratio = value / max
  const over = ratio > 1
  return (
    <div
      className={cn('relative h-2.5 w-full overflow-hidden rounded-full', over ? 'hatch-danger bg-danger-50' : 'hatch-soft bg-surface-muted', className)}
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-300', over ? 'bg-danger' : 'bg-brand')}
        style={{ width: `${Math.min(100, ratio * 100)}%` }}
      />
    </div>
  )
}
