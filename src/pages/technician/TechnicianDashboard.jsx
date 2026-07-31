import { Link } from 'react-router-dom'
import { ClipboardList, Inbox, CheckCircle2, AlertTriangle } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import StatCard from '../../components/ui/StatCard'
import TicketCard from '../../components/tickets/TicketCard'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useTickets } from '../../hooks/useTickets'
import { useNotifications } from '../../hooks/useNotifications'

export default function TechnicianDashboard() {
  const { profile } = useAuth()
  const { tickets: assigned, loading: loadingAssigned } = useTickets({ assignedTo: profile?.id })
  const { tickets: queue, loading: loadingQueue } = useTickets({ unassigned: true, statusIn: ['new'] })
  const { unreadMessageCountByTicket } = useNotifications()

  const active = assigned.filter((t) => !['resolved', 'closed'].includes(t.status))
  const critical = assigned.filter((t) => t.priority === 'critical' && !['resolved', 'closed'].includes(t.status))

  return (
    <DashboardLayout title={`Welcome, ${profile?.full_name?.split(' ')[0] ?? ''}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Assigned to you" value={assigned.length} icon={ClipboardList} />
        <StatCard label="Active" value={active.length} icon={CheckCircle2} tone="scrub" />
        <StatCard label="Unassigned queue" value={queue.length} icon={Inbox} tone="amber" />
        <StatCard label="Critical" value={critical.length} icon={AlertTriangle} tone="crit" />
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100">Your active tickets</h2>
        <Button as={Link} to="/tickets" variant="ghost" size="sm">View all</Button>
      </div>
      {loadingAssigned && <p className="text-sm text-ink-400">Loading…</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {active.slice(0, 4).map((t) => <TicketCard key={t.id} ticket={t} unreadCount={unreadMessageCountByTicket[t.id] ?? 0} />)}
        {!loadingAssigned && active.length === 0 && <p className="text-sm text-ink-400">Nothing active right now — nice work.</p>}
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100">Unassigned queue</h2>
        <Button as={Link} to="/tickets/queue" variant="ghost" size="sm">View all</Button>
      </div>
      {loadingQueue && <p className="text-sm text-ink-400">Loading…</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {queue.slice(0, 4).map((t) => <TicketCard key={t.id} ticket={t} unreadCount={unreadMessageCountByTicket[t.id] ?? 0} />)}
        {!loadingQueue && queue.length === 0 && <p className="text-sm text-ink-400">Queue is empty.</p>}
      </div>
    </DashboardLayout>
  )
}
