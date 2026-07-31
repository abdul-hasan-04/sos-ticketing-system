import clsx from 'clsx'
import { Loader2 } from 'lucide-react'

const variants = {
  primary: 'bg-scrub-600 text-white hover:bg-scrub-700 active:bg-scrub-900 shadow-sm',
  secondary:
    'bg-white dark:bg-ink-800 text-ink-800 dark:text-paper-100 border border-ink-100 dark:border-ink-600 hover:bg-paper-100 dark:hover:bg-ink-700',
  ghost: 'text-ink-600 dark:text-ink-200 hover:bg-ink-100/70 dark:hover:bg-ink-700/70',
  danger: 'bg-crit-500 text-white hover:bg-crit-600',
  subtle: 'bg-scrub-50 dark:bg-scrub-950 text-scrub-700 dark:text-scrub-300 hover:bg-scrub-100 dark:hover:bg-scrub-900',
}

const sizes = {
  sm: 'text-xs px-2.5 py-1.5 gap-1.5',
  md: 'text-sm px-3.5 py-2 gap-2',
  lg: 'text-sm px-5 py-2.5 gap-2',
}

export default function Button({
  as: Comp = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  children,
  disabled,
  ...props
}) {
  return (
    <Comp
      className={clsx(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : Icon ? <Icon size={16} /> : null}
      {children}
    </Comp>
  )
}
