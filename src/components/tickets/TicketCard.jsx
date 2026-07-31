import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Paperclip, MessageSquare, RefreshCw } from 'lucide-react'
import Card from '../ui/Card'
import { StatusPill, PriorityPill } from '../ui/Pill'
import Avatar from '../ui/Avatar'
import { formatDistanceToNow } from 'date-fns'

export default function TicketCard({ ticket, to, unreadCount = 0 }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
      <Link to={to ?? `/tickets/${ticket.id}`}>
        <Card className="p-4 hover:border-scrub-300 dark:hover:border-scrub-600 transition-colors cursor-pointer relative">
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1.5 rounded-full bg-crit-500 text-white text-[11px] font-semibold flex items-center gap-1 justify-center ring-2 ring-paper-50 dark:ring-ink-950">
              <MessageSquare size={10} /> {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs text-ink-400">{ticket.ticket_number}</span>
                {ticket.is_recurring && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-amber-100 dark:bg-ink-700 rounded-full px-2 py-0.5">
                    <RefreshCw size={10} /> Recurring
                  </span>
                )}
              </div>
              <h3 className="font-display font-semibold text-ink-900 dark:text-paper-100 truncate">{ticket.title}</h3>
              <p className="text-sm text-ink-400 mt-0.5">
                {ticket.category?.name} · {ticket.department?.name}
                {ticket.section?.name ? ` / ${ticket.section.name}` : ''}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <StatusPill status={ticket.status} />
              <PriorityPill priority={ticket.priority} />
            </div>
          </div>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-ink-100 dark:border-ink-700">
            <div className="flex items-center gap-2">
              <Avatar name={ticket.created_by_profile?.full_name ?? '?'} size="sm" />
              <span className="text-xs text-ink-400">
                {ticket.assigned_to_profile ? `→ ${ticket.assigned_to_profile.full_name}` : 'Unassigned'}
              </span>
            </div>
            <span className="text-xs text-ink-300">
              {formatDistanceToNow(new Date(ticket.created_at), { addSuffix: true })}
            </span>
          </div>
        </Card>
      </Link>
    </motion.div>
  )
}
