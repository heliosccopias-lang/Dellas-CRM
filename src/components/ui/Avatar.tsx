import { cn, initials } from '../../lib/utils'

const palette = ['#C4500F', '#111111', '#B4470B', '#3A3A3A', '#8A3A0A', '#5A4A3F']

function colorFor(name: string) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return palette[h % palette.length]
}

export function Avatar({ name, size = 32, className, ring }: { name: string; size?: number; className?: string; ring?: boolean }) {
  return (
    <span
      title={name}
      aria-label={name}
      role="img"
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none', ring && 'ring-2 ring-white', className)}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36), background: colorFor(name) }}
    >
      {initials(name)}
    </span>
  )
}

export function AvatarStack({ names, size = 30, max = 4 }: { names: string[]; size?: number; max?: number }) {
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  return (
    <div className="flex items-center">
      {shown.map((n, i) => (
        <Avatar key={n + i} name={n} size={size} ring className={i > 0 ? '-ml-2' : ''} />
      ))}
      {rest > 0 && (
        <span
          className="-ml-2 inline-flex items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-ink ring-2 ring-white"
          style={{ width: size, height: size }}
        >
          +{rest}
        </span>
      )}
    </div>
  )
}
