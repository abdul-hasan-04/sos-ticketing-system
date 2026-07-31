import Card from '../ui/Card'
import clsx from 'clsx'

export default function StatCard({ label, value, icon: Icon, tone = 'default' }) {
  const tones = {
    default: 'text-ink-700 dark:text-paper-100 bg-ink-100 dark:bg-ink-700',
    scrub: 'text-scrub-700 dark:text-scrub-300 bg-scrub-50 dark:bg-scrub-950',
    amber: 'text-amber-600 bg-amber-100 dark:bg-ink-700',
    crit: 'text-crit-600 bg-crit-100 dark:bg-ink-700',
  }
  return (
    <Card className="p-4 flex items-center gap-3.5">
      <div className={clsx('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', tones[tone])}>
        <Icon size={19} />
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-ink-900 dark:text-paper-100 leading-none">{value}</p>
        <p className="text-xs text-ink-400 mt-1">{label}</p>
      </div>
    </Card>
  )
}
