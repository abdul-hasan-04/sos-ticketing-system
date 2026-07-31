import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Moon, Sun, LogOut, ChevronDown, MessageSquare, Activity, UserPlus, CheckCheck, Ticket, UserCog } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useNotifications } from '../../hooks/useNotifications'
import { ROLE_LABELS } from '../../lib/constants'
import Avatar from '../ui/Avatar'
import { formatDistanceToNow } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'

const TYPE_ICON = {
  message: MessageSquare,
  status_change: Activity,
  assignment: UserPlus,
  new_ticket: Ticket,
  new_user: UserCog,
  general: Bell,
}

const TYPE_TONE = {
  message: 'bg-scrub-50 dark:bg-scrub-950 text-scrub-600 dark:text-scrub-300',
  status_change: 'bg-amber-100 dark:bg-ink-700 text-amber-600',
  assignment: 'bg-ink-100 dark:bg-ink-700 text-ink-500 dark:text-ink-200',
  new_ticket: 'bg-crit-100 dark:bg-ink-700 text-crit-600',
  new_user: 'bg-scrub-50 dark:bg-scrub-950 text-scrub-600 dark:text-scrub-300',
  general: 'bg-ink-100 dark:bg-ink-700 text-ink-500 dark:text-ink-200',
}

function NotificationBadge({ count }) {
  if (count <= 0) return null
  return (
    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-crit-500 text-white text-[10px] font-semibold flex items-center justify-center leading-none ring-2 ring-paper-50 dark:ring-ink-950">
      {count > 9 ? '9+' : count}
    </span>
  )
}

export default function Topbar({ title }) {
  const { profile, signOut, role } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { notifications, unreadCount, markAllRead, markRead } = useNotifications()
  const [showNotifs, setShowNotifs] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const navigate = useNavigate()

  const openNotification = async (n) => {
    if (!n.is_read) await markRead(n.id)
    setShowNotifs(false)
    if (n.ticket_id) navigate(`/tickets/${n.ticket_id}`)
  }

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 border-b border-ink-100 dark:border-ink-700 bg-paper-50/90 dark:bg-ink-950/90 backdrop-blur">
      <div>
        <h1 className="font-display font-semibold text-lg text-ink-900 dark:text-paper-100">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="relative">
          <button
            onClick={() => { setShowNotifs((s) => !s); setShowMenu(false) }}
            className="relative p-2 rounded-lg text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={18} />
            <NotificationBadge count={unreadCount} />
          </button>
          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 mt-2 w-96 max-h-[28rem] overflow-hidden rounded-2xl border border-ink-100 dark:border-ink-700 bg-white dark:bg-ink-800 shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100 dark:border-ink-700">
                  <div>
                    <p className="font-display font-semibold text-sm text-ink-900 dark:text-paper-100">Notifications</p>
                    {unreadCount > 0 && <p className="text-xs text-ink-400">{unreadCount} unread</p>}
                  </div>
                  <button
                    onClick={markAllRead}
                    disabled={unreadCount === 0}
                    className="flex items-center gap-1.5 text-xs font-medium text-scrub-600 hover:text-scrub-700 disabled:text-ink-300 disabled:cursor-not-allowed"
                  >
                    <CheckCheck size={13} /> Mark all read
                  </button>
                </div>

                <div className="overflow-y-auto">
                  {notifications.length === 0 && (
                    <p className="text-sm text-ink-300 text-center py-10">You're all caught up</p>
                  )}
                  {notifications.map((n) => {
                    const Icon = TYPE_ICON[n.type] ?? Bell
                    return (
                      <button
                        key={n.id}
                        onClick={() => openNotification(n)}
                        className={clsx(
                          'w-full flex items-start gap-3 text-left px-4 py-3 border-b border-ink-100/70 dark:border-ink-700/70 last:border-0 transition-colors hover:bg-paper-100 dark:hover:bg-ink-700 relative',
                          !n.is_read && 'bg-scrub-50/60 dark:bg-scrub-950/40'
                        )}
                      >
                        {!n.is_read && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-scrub-500" />}
                        <div className={clsx('h-8 w-8 rounded-lg flex items-center justify-center shrink-0', TYPE_TONE[n.type] ?? TYPE_TONE.general)}>
                          <Icon size={14} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={clsx('text-sm leading-snug', !n.is_read ? 'font-semibold text-ink-900 dark:text-paper-100' : 'font-medium text-ink-600 dark:text-ink-200')}>
                            {n.title}
                          </p>
                          {n.body && <p className="text-xs text-ink-400 mt-0.5 line-clamp-2">{n.body}</p>}
                          <p className="text-[10px] text-ink-300 mt-1">
                            {n.ticket?.ticket_number ? `${n.ticket.ticket_number} · ` : ''}
                            {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          <button
            onClick={() => { setShowMenu((s) => !s); setShowNotifs(false) }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-lg hover:bg-ink-100 dark:hover:bg-ink-800 transition-colors"
          >
            <Avatar name={profile?.full_name ?? '?'} size="sm" />
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-ink-800 dark:text-paper-100 leading-tight">{profile?.full_name}</p>
              <p className="text-[10px] text-ink-400 leading-tight">{ROLE_LABELS[role]}</p>
            </div>
            <ChevronDown size={14} className="text-ink-300" />
          </button>
          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="absolute right-0 mt-2 w-48 rounded-xl border border-ink-100 dark:border-ink-700 bg-white dark:bg-ink-800 shadow-xl p-1.5"
              >
                <button
                  onClick={async () => { await signOut(); navigate('/login') }}
                  className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-crit-600 hover:bg-crit-100 dark:hover:bg-ink-700 transition-colors"
                >
                  <LogOut size={15} /> Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
