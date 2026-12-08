import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  size?: 'sm' | 'md'
  tone?: 'light' | 'dark'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'md', tone = 'light', className, type = 'button', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full transition duration-150',
        size === 'md' ? 'h-10 w-10' : 'h-8 w-8',
        tone === 'light'
          ? 'border border-line bg-white text-body hover:border-brand-300 hover:text-brand-ink'
          : 'border border-white/15 bg-white/10 text-white hover:bg-white/20',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
