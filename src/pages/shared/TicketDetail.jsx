import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import { StatusPill, PriorityPill } from '../../components/ui/Pill'
import Avatar from '../../components/ui/Avatar'
import TicketTimeline from '../../components/tickets/TicketTimeline'
import TicketChat from '../../components/tickets/TicketChat'
import AttachmentUploader from '../../components/tickets/AttachmentUploader'
import TicketStatusUpdater from '../../components/tickets/TicketStatusUpdater'
import { useTicket, useTickets } from '../../hooks/useTickets'
import { useTicketHistory } from '../../hooks/useTicketHistory'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { ROLES } from '../../lib/constants'

export default function TicketDetail() {
  const { id } = useParams()
  const { profile, role } = useAuth()
  const { ticket, loading } = useTicket(id)
  const { history } = useTicketHistory(id)
  const { updateTicket } = useTickets({})
  const [technicians, setTechnicians] = useState([])

  const isStaff = role === ROLES.ADMIN || role === ROLES.TECHNICIAN

  useEffect(() => {
    if (!isStaff) return
    supabase.from('profiles').select('id,full_name').eq('role', 'technician').then(({ data }) => setTechnicians(data ?? []))
  }, [isStaff])

  if (loading || !ticket) {
    return (
      <DashboardLayout title="Ticket">
        <p className="text-ink-400 text-sm">Loading ticket…</p>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title={ticket.ticket_number}>
      <Link to="/tickets" className="inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-700 dark:hover:text-paper-100 mb-4">
        <ArrowLeft size={15} /> Back to tickets
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="font-mono text-xs text-ink-400">{ticket.ticket_number}</span>
                <h1 className="font-display text-xl font-bold text-ink-900 dark:text-paper-100 mt-0.5">{ticket.title}</h1>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <StatusPill status={ticket.status} />
                <PriorityPill priority={ticket.priority} />
              </div>
            </div>
            <p className="text-sm text-ink-600 dark:text-ink-200 whitespace-pre-wrap">{ticket.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-ink-100 dark:border-ink-700 text-sm">
              <div>
                <p className="text-xs text-ink-300 mb-0.5">Category</p>
                <p className="text-ink-700 dark:text-paper-100">{ticket.category?.name ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-300 mb-0.5">Department</p>
                <p className="text-ink-700 dark:text-paper-100">{ticket.department?.name ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-300 mb-0.5">Section</p>
                <p className="text-ink-700 dark:text-paper-100">{ticket.section?.name ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-300 mb-0.5">Equipment</p>
                <p className="text-ink-700 dark:text-paper-100">{ticket.equipment?.name ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-300 mb-0.5">Reported by</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Avatar name={ticket.created_by_profile?.full_name ?? '?'} size="sm" />
                  <span className="text-ink-700 dark:text-paper-100">{ticket.created_by_profile?.full_name}</span>
                </div>
              </div>
              <div>
                <p className="text-xs text-ink-300 mb-0.5">Assigned to</p>
                <p className="text-ink-700 dark:text-paper-100">{ticket.assigned_to_profile?.full_name ?? 'Unassigned'}</p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-3">Progress</h2>
            <TicketTimeline status={ticket.status} history={history} />
          </Card>

          <Card className="p-5">
            <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-3">Conversation</h2>
            <TicketChat ticketId={ticket.id} isStaff={isStaff} />
          </Card>
        </div>

        <div className="space-y-5">
          {isStaff && (
            <Card className="p-5">
              <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-3">Manage ticket</h2>
              <TicketStatusUpdater
                ticket={ticket}
                technicians={technicians}
                onUpdate={(patch) => updateTicket(ticket.id, patch)}
              />
            </Card>
          )}

          <Card className="p-5">
            <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-3">Attachments</h2>
            <AttachmentUploader ticketId={ticket.id} isStaff={isStaff} />
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
