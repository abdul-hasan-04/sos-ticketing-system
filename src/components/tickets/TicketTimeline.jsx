import { TICKET_STATUSES, STATUS_LABELS } from '../../lib/constants'
import clsx from 'clsx'

// The signature element: a heart-monitor "vitals" line runs through the
// ticket lifecycle. Passed beats are solid, the current beat pulses live,
// remaining beats are flat — literally charting the ticket's vital signs.
export default function TicketTimeline({ status, history = [] }) {
  const currentIndex = TICKET_STATUSES.indexOf(status)
  const width = 720
  const height = 90
  const stepX = width / (TICKET_STATUSES.length - 1)
  const midY = height / 2

  const spike = (cx) =>
    `M ${cx - stepX / 2} ${midY} L ${cx - 18} ${midY} L ${cx - 9} ${midY - 26} L ${cx} ${midY + 22} L ${cx + 9} ${midY} L ${cx + stepX / 2} ${midY}`

  const historyByStatus = Object.fromEntries(
    history.filter((h) => h.to_status).map((h) => [h.to_status, h])
  )

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[640px] h-24" aria-hidden="true">
        <line x1={0} y1={midY} x2={width} y2={midY} className="stroke-ink-100 dark:stroke-ink-700" strokeWidth="1.5" />
        {TICKET_STATUSES.map((s, i) => {
          if (i === TICKET_STATUSES.length - 1) return null
          const cx = i * stepX + stepX / 2
          const passed = i < currentIndex
          return (
            <path
              key={s}
              d={spike(cx + stepX / 2)}
              fill="none"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              className={clsx(
                i <= currentIndex ? 'pulse-trace stroke-scrub-500' : 'stroke-ink-200 dark:stroke-ink-700',
                passed && 'opacity-90'
              )}
            />
          )
        })}
      </svg>
      <div className="flex justify-between -mt-2 min-w-[640px]">
        {TICKET_STATUSES.map((s, i) => {
          const passed = i < currentIndex
          const active = i === currentIndex
          const done = passed || active
          const at = historyByStatus[s]?.created_at
          return (
            <div key={s} className="flex flex-col items-center text-center" style={{ width: `${100 / TICKET_STATUSES.length}%` }}>
              <span
                className={clsx(
                  'h-2.5 w-2.5 rounded-full mb-1.5 ring-4',
                  done ? 'bg-scrub-500 ring-scrub-100 dark:ring-scrub-950' : 'bg-ink-200 dark:bg-ink-700 ring-transparent',
                  active && 'node-live'
                )}
              />
              <span className={clsx('text-[11px] font-medium', done ? 'text-ink-800 dark:text-paper-100' : 'text-ink-300')}>
                {STATUS_LABELS[s]}
              </span>
              {at && (
                <span className="text-[10px] text-ink-300 font-mono">
                  {new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
