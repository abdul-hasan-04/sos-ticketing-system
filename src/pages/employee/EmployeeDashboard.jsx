import { Link } from 'react-router-dom'
import { Ticket, Clock, CheckCircle2, PlusCircle } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import StatCard from '../../components/ui/StatCard'
import TicketCard from '../../components/tickets/TicketCard'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useTickets } from '../../hooks/useTickets'
import { useNotifications } from '../../hooks/useNotifications'

export default function EmployeeDashboard() {
  const { profile } = useAuth()
  const { tickets, loading } = useTickets({ createdBy: profile?.id })
  const { unreadMessageCountByTicket } = useNotifications()

  const open = tickets.filter((t) => !['resolved', 'closed'].includes(t.status))
  const resolved = tickets.filter((t) => ['resolved', 'closed'].includes(t.status))

  return (
    <DashboardLayout title={`Welcome, ${profile?.full_name?.split(' ')[0] ?? ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="grid grid-cols-3 gap-3 flex-1 min-w-[280px]">
          <StatCard label="Total reported" value={tickets.length} icon={Ticket} tone="default" />
          <StatCard label="In progress" value={open.length} icon={Clock} tone="amber" />
          <StatCard label="Resolved" value={resolved.length} icon={CheckCircle2} tone="scrub" />
        </div>
        <Button as={Link} to="/tickets/new" icon={PlusCircle}>Report an issue</Button>
      </div>

      <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-3">Your recent tickets</h2>
      {loading && <p className="text-sm text-ink-400">Loading…</p>}
      {!loading && tickets.length === 0 && (
        <div className="text-center py-14 text-ink-400 text-sm">
          You haven't reported any issues yet.
          <div className="mt-3">
            <Button as={Link} to="/tickets/new" icon={PlusCircle} variant="subtle">Report your first issue</Button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.slice(0, 6).map((t) => <TicketCard key={t.id} ticket={t} unreadCount={unreadMessageCountByTicket[t.id] ?? 0} />)}
      </div>
    </DashboardLayout>
  )
}
