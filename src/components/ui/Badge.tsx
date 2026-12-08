import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type Tone = 'brand' | 'soft' | 'dark' | 'muted' | 'danger' | 'warning' | 'outline' | 'hatch'

const tones: Record<Tone, string> = {
  brand: 'bg-brand text-on-brand',
  soft: 'bg-brand-50 text-brand-ink',
  dark: 'bg-dark-950 text-white',
  muted: 'bg-surface-muted text-muted',
  danger: 'bg-danger-50 text-danger',
  warning: 'bg-warning-50 text-[#8a5a00]',
  outline: 'border border-line bg-white text-body',
  hatch: 'hatch-soft border border-brand-100 bg-white text-money',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone
  caps?: boolean
}

/** Badge em pílula. `caps` = caixa-alta pequena (rótulos de seção/página). */
export function Badge({ tone = 'soft', caps, className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap',
        caps ? 'px-3 py-1 text-[10.5px] tracking-[0.08em] uppercase' : 'px-2.5 py-0.5 text-xs',
        tones[tone],
        className,
      )}
      {...rest}
    />
  )
}
