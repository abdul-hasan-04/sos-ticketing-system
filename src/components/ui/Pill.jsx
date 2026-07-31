import clsx from 'clsx'
import { STATUS_COLORS, STATUS_LABELS, PRIORITY_COLORS } from '../../lib/constants'

export function StatusPill({ status, className }) {
  const c = STATUS_COLORS[status] ?? STATUS_COLORS.new
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        c.bg,
        c.text,
        className
      )}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full', c.dot)} />
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

export function PriorityPill({ priority, className }) {
  const c = PRIORITY_COLORS[priority] ?? PRIORITY_COLORS.medium
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize',
        c.bg,
        c.text,
        className
      )}
    >
      {priority}
    </span>
  )
}
