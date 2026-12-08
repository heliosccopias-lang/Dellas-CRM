import { Check } from 'lucide-react'
import { OPPORTUNITY_STAGES } from '../../lib/labels'
import { cn } from '../../lib/utils'
import type { OpportunityStage } from '../../types'

/** Seletor visual de etapa (5 etapas do funil). */
export function StageSelector({ value, onChange }: { value: OpportunityStage; onChange: (s: OpportunityStage) => void }) {
  const idx = OPPORTUNITY_STAGES.findIndex((s) => s.id === value)
  return (
    <div role="radiogroup" aria-label="Etapa do funil" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {OPPORTUNITY_STAGES.map((s, i) => {
        const active = s.id === value
        const passed = value !== 'lost' && s.id !== 'lost' && i < idx
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(s.id)}
            className={cn(
              'flex items-center gap-2 rounded-full border px-3 py-2 text-left text-xs font-semibold transition',
              active
                ? s.id === 'lost'
                  ? 'border-danger bg-danger text-white'
                  : 'border-dark-950 bg-dark-950 text-white'
                : passed
                  ? 'border-brand-300 bg-brand-50 text-brand-ink'
                  : 'border-line bg-white text-body hover:border-brand-300',
            )}
          >
            <span
              className={cn('inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px]', active ? 'bg-white/20' : 'bg-surface-muted')}
              style={!active && !passed ? { boxShadow: `inset 0 0 0 2px ${s.color}` } : undefined}
            >
              {passed ? <Check size={11} aria-hidden /> : i + 1}
            </span>
            <span className="leading-tight">{s.label}</span>
          </button>
        )
      })}
    </div>
  )
}
