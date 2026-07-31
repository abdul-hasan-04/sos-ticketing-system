import clsx from 'clsx'

export default function Card({ className, children, as: Comp = 'div', ...props }) {
  return (
    <Comp
      className={clsx(
        'rounded-2xl bg-white dark:bg-ink-800 border border-ink-100/70 dark:border-ink-700 shadow-[var(--shadow-card)]',
        className
      )}
      {...props}
    >
      {children}
    </Comp>
  )
}
