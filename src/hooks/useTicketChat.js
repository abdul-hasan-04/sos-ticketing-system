import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useTicketChat(ticketId, { includeInternal = false } = {}) {
  const { profile } = useAuth()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchMessages = useCallback(async () => {
    if (!ticketId) return
    setLoading(true)
    let query = supabase
      .from('ticket_messages')
      .select('*, sender:sender_id(id,full_name,role,avatar_url)')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true })
    if (!includeInternal) query = query.eq('is_internal_note', false)
    const { data } = await query
    setMessages(data ?? [])
    setLoading(false)
  }, [ticketId, includeInternal])

  useEffect(() => {
    fetchMessages()
  }, [fetchMessages])

  useEffect(() => {
    if (!ticketId) return
    const channel = supabase
      .channel(`chat-${ticketId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'ticket_messages', filter: `ticket_id=eq.${ticketId}` },
        () => fetchMessages()
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [ticketId, fetchMessages])

  const sendMessage = async (body, isInternalNote = false) => {
    if (!body.trim()) return
    const { error } = await supabase.from('ticket_messages').insert({
      ticket_id: ticketId,
      sender_id: profile.id,
      body: body.trim(),
      is_internal_note: isInternalNote,
    })
    if (error) throw error
  }

  return { messages, loading, sendMessage }
}
