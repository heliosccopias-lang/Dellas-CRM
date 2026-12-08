import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useId } from 'react'
import { cn } from '../../lib/utils'

const base =
  'w-full rounded-full border border-line bg-surface-muted px-4 text-sm text-ink placeholder:text-muted focus:border-brand-300 focus:bg-white focus:outline-none'

function Wrap({ label, hint, id, children, className }: { label: string; hint?: string; id: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
        {label}
      </label>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  )
}

export function TextField({ label, hint, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId()
  return (
    <Wrap label={label} hint={hint} id={id} className={className}>
      <input id={id} className={cn(base, 'h-11')} {...rest} />
    </Wrap>
  )
}

export function SelectField({ label, hint, className, options, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; options: Array<{ value: string; label: string }> }) {
  const id = useId()
  return (
    <Wrap label={label} hint={hint} id={id} className={className}>
      <select id={id} className={cn(base, 'h-11 appearance-none')} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrap>
  )
}

export function TextArea({ label, hint, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = useId()
  return (
    <Wrap label={label} hint={hint} id={id} className={className}>
      <textarea id={id} className={cn(base, 'min-h-24 rounded-[18px] py-3')} {...rest} />
    </Wrap>
  )
}
