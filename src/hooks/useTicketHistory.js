import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useTicketHistory(ticketId) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchHistory = useCallback(async () => {
    if (!ticketId) return
    setLoading(true)
    const { data } = await supabase
      .from('ticket_status_history')
      .select('*, changed_by_profile:changed_by(id,full_name)')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true })
    setHistory(data ?? [])
    setLoading(false)
  }, [ticketId])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  useEffect(() => {
    if (!ticketId) return
    const channel = supabase
      .channel(`history-${ticketId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'ticket_status_history', filter: `ticket_id=eq.${ticketId}` },
        () => fetchHistory()
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [ticketId, fetchHistory])

  return { history, loading }
}
