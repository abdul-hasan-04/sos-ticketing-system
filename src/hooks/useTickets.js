import { useCallback, useEffect, useState, useRef, useId } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const TICKET_SELECT = `
  *,
  category:category_id(id,name),
  department:department_id(id,name),
  section:section_id(id,name),
  equipment:equipment_id(id,name,asset_tag),
  created_by_profile:created_by(id,full_name,avatar_url),
  assigned_to_profile:assigned_to(id,full_name,avatar_url)
`

export function useTickets(filters = {}) {
  const { profile } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const instanceId = useId()

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    let query = supabase.from('tickets').select(TICKET_SELECT).order('created_at', { ascending: false })

    if (filters.status) query = query.eq('status', filters.status)
    if (filters.statusIn) query = query.in('status', filters.statusIn)
    if (filters.priority) query = query.eq('priority', filters.priority)
    if (filters.departmentId) query = query.eq('department_id', filters.departmentId)
    if (filters.categoryId) query = query.eq('category_id', filters.categoryId)
    if (filters.assignedTo) query = query.eq('assigned_to', filters.assignedTo)
    if (filters.createdBy) query = query.eq('created_by', filters.createdBy)
    if (filters.mineOnly && profile) query = query.eq('created_by', profile.id)
    if (filters.search) query = query.ilike('title', `%${filters.search}%`)
    if (filters.unassigned) query = query.is('assigned_to', null)

    const { data, error } = await query
    if (error) setError(error)
    else setTickets(data ?? [])
    setLoading(false)
  }, [JSON.stringify(filters), profile?.id])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  useEffect(() => {
    const channel = supabase
      .channel(`tickets-changes-${instanceId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, () => {
        fetchTickets()
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [fetchTickets, instanceId])

  const createTicket = async (payload) => {
    const { data, error } = await supabase
      .from('tickets')
      .insert({ ...payload, created_by: profile.id })
      .select(TICKET_SELECT)
      .single()
    if (error) throw error
    return data
  }

  const updateTicket = async (id, patch) => {
    const { data, error } = await supabase
      .from('tickets')
      .update(patch)
      .eq('id', id)
      .select(TICKET_SELECT)
      .single()
    if (error) throw error
    return data
  }

  return { tickets, loading, error, refetch: fetchTickets, createTicket, updateTicket }
}

export function useTicket(id) {
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchOne = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const { data } = await supabase.from('tickets').select(TICKET_SELECT).eq('id', id).single()
    setTicket(data)
    setLoading(false)
  }, [id])

  useEffect(() => {
    fetchOne()
  }, [fetchOne])

  useEffect(() => {
    if (!id) return
    const channel = supabase
      .channel(`ticket-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets', filter: `id=eq.${id}` }, () => {
        fetchOne()
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id, fetchOne])

  return { ticket, loading, refetch: fetchOne }
}
