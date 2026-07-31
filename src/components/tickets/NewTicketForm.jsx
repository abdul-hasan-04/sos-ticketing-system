import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useTickets } from '../../hooks/useTickets'
import { useAuth } from '../../context/AuthContext'
import { Label, Input, Select, Textarea } from '../ui/Field'
import { PRIORITIES } from '../../lib/constants'
import Button from '../ui/Button'

export default function NewTicketForm({ onCreated }) {
  const { profile } = useAuth()
  const { createTicket } = useTickets({})
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [departments, setDepartments] = useState([])
  const [sections, setSections] = useState([])
  const [equipment, setEquipment] = useState([])

  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    department_id: profile?.department_id ?? '',
    section_id: profile?.section_id ?? '',
    equipment_id: '',
    priority: 'medium',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    supabase.from('issue_categories').select('*').order('name').then(({ data }) => setCategories(data ?? []))
    supabase.from('departments').select('*').order('name').then(({ data }) => setDepartments(data ?? []))
  }, [])

  useEffect(() => {
    if (!form.department_id) return setSections([])
    supabase
      .from('sections')
      .select('*')
      .eq('department_id', form.department_id)
      .order('name')
      .then(({ data }) => setSections(data ?? []))
  }, [form.department_id])

  useEffect(() => {
    if (!form.department_id) return setEquipment([])
    supabase
      .from('equipment')
      .select('*')
      .eq('department_id', form.department_id)
      .then(({ data }) => setEquipment(data ?? []))
  }, [form.department_id])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim() || !form.category_id) {
      toast.error('Fill in the title, description and category')
      return
    }
    setSubmitting(true)
    try {
      const payload = { ...form }
      Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null })
      const ticket = await createTicket(payload)
      toast.success(`Ticket ${ticket.ticket_number} created`)
      onCreated ? onCreated(ticket) : navigate(`/tickets/${ticket.id}`)
    } catch (err) {
      toast.error(err.message ?? 'Could not create ticket')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={form.title} onChange={set('title')} placeholder="e.g. Reception printer won't print" />
      </div>

      <div>
        <Label htmlFor="description">Describe the problem</Label>
        <Textarea id="description" rows={4} value={form.description} onChange={set('description')} placeholder="What happened, when it started, anything you already tried…" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="category">Issue category</Label>
          <Select id="category" value={form.category_id} onChange={set('category_id')}>
            <option value="">Select…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="priority">Priority</Label>
          <Select id="priority" value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => <option key={p} value={p} className="capitalize">{p}</option>)}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="department">Department</Label>
          <Select id="department" value={form.department_id ?? ''} onChange={set('department_id')}>
            <option value="">Select…</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="section">Section</Label>
          <Select id="section" value={form.section_id ?? ''} onChange={set('section_id')} disabled={!sections.length}>
            <option value="">{sections.length ? 'Select…' : 'No sections'}</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
      </div>

      {equipment.length > 0 && (
        <div>
          <Label htmlFor="equipment">Related equipment (optional)</Label>
          <Select id="equipment" value={form.equipment_id ?? ''} onChange={set('equipment_id')}>
            <option value="">None</option>
            {equipment.map((eq) => <option key={eq.id} value={eq.id}>{eq.name} {eq.asset_tag ? `(${eq.asset_tag})` : ''}</option>)}
          </Select>
        </div>
      )}

      <Button type="submit" loading={submitting} className="w-full">Submit ticket</Button>
    </form>
  )
}
