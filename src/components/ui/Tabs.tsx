import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface TabItem<T extends string> {
  id: T
  label: ReactNode
  count?: number
  badge?: ReactNode
}

interface TabsProps<T extends string> {
  items: TabItem<T>[]
  value: T
  onChange: (v: T) => void
  label: string
  variant?: 'pill' | 'dark'
  className?: string
}

/** Abas em pílula, navegáveis por teclado (setas esquerda/direita). */
export function Tabs<T extends string>({ items, value, onChange, label, variant = 'pill', className }: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length
    onChange(items[next].id)
    refs.current[next]?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'scroll-thin flex max-w-full gap-1 overflow-x-auto rounded-full p-1',
        variant === 'pill' ? 'border border-line bg-surface-muted' : 'bg-white/10',
        className,
      )}
    >
      {items.map((t, i) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition duration-150',
              variant === 'pill'
                ? active
                  ? 'bg-white text-ink shadow-[0_1px_3px_rgba(17,17,17,0.1)]'
                  : 'text-muted hover:text-ink'
                : active
                  ? 'bg-white text-ink'
                  : 'text-white/75 hover:text-white',
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={cn('rounded-full px-2 py-px text-[11px]', active ? 'bg-brand text-on-brand' : 'bg-white/70 text-muted')}>
                {t.count}
              </span>
            )}
            {t.badge}
          </button>
        )
      })}
    </div>
  )
}
