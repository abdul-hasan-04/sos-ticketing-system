import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import toast from 'react-hot-toast'

const NotificationsContext = createContext(null)

export function NotificationsProvider({ children }) {
  const { profile } = useAuth()
  const [notifications, setNotifications] = useState([])

  const fetchNotifications = useCallback(async () => {
    if (!profile) return
    const { data } = await supabase
      .from('notifications')
      .select('*, ticket:ticket_id(id,ticket_number)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(30)
    setNotifications(data ?? [])
  }, [profile])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  // One subscription per signed-in user, no matter how many components
  // read notifications — avoids duplicate channels and duplicate toasts.
  useEffect(() => {
    if (!profile) return
    const channel = supabase
      .channel(`notifications-${profile.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev])
          const icons = { message: '💬', new_ticket: '🎫', new_user: '👤', assignment: '📌', status_change: '⚡' }
          toast(payload.new.title, { icon: icons[payload.new.type] ?? '🔔' })
        }
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [profile?.id])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const unreadMessageCountByTicket = useMemo(() => {
    const map = {}
    notifications
      .filter((n) => !n.is_read && n.type === 'message' && n.ticket_id)
      .forEach((n) => { map[n.ticket_id] = (map[n.ticket_id] ?? 0) + 1 })
    return map
  }, [notifications])

  const markAllRead = async () => {
    if (!profile) return
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id)
    if (unreadIds.length === 0) return
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    await supabase.from('notifications').update({ is_read: true }).in('id', unreadIds)
  }

  const markRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  }

  const value = {
    notifications,
    unreadCount,
    unreadMessageCountByTicket,
    markAllRead,
    markRead,
    refetch: fetchNotifications,
  }

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider')
  return ctx
}
