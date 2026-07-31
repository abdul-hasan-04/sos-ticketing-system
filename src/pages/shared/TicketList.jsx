import { useMemo, useState } from 'react'
import { Search, PlusCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout'
import TicketCard from '../../components/tickets/TicketCard'
import { Input, Select } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { useTickets } from '../../hooks/useTickets'
import { useNotifications } from '../../hooks/useNotifications'
import { useAuth } from '../../context/AuthContext'
import { ROLES, TICKET_STATUSES, STATUS_LABELS, PRIORITIES } from '../../lib/constants'

export default function TicketList({ mode = 'mine', title = 'Tickets' }) {
  const { profile, role } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')

  const baseFilters = useMemo(() => {
    if (mode === 'mine' && role === ROLES.EMPLOYEE) return { createdBy: profile?.id }
    if (mode === 'assigned' && role === ROLES.TECHNICIAN) return { assignedTo: profile?.id }
    if (mode === 'queue') return { unassigned: true, statusIn: ['new'] }
    return {}
  }, [mode, role, profile?.id])

  const filters = {
    ...baseFilters,
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(search ? { search } : {}),
  }

  const { tickets, loading } = useTickets(filters)
  const { unreadMessageCountByTicket } = useNotifications()

  return (
    <DashboardLayout title={title}>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets by title…" className="pl-9" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-48">
          <option value="">All statuses</option>
          {TICKET_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </Select>
        <Select value={priority} onChange={(e) => setPriority(e.target.value)} className="sm:w-44">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p} className="capitalize">{p}</option>)}
        </Select>
        {role === ROLES.EMPLOYEE && (
          <Button as={Link} to="/tickets/new" icon={PlusCircle} className="whitespace-nowrap">
            New ticket
          </Button>
        )}
      </div>

      {loading && <p className="text-sm text-ink-400">Loading tickets…</p>}
      {!loading && tickets.length === 0 && (
        <p className="text-sm text-ink-400 py-12 text-center">No tickets match your filters.</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.map((t) => <TicketCard key={t.id} ticket={t} unreadCount={unreadMessageCountByTicket[t.id] ?? 0} />)}
      </div>
    </DashboardLayout>
  )
}
