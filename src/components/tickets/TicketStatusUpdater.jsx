import { useState } from 'react'
import toast from 'react-hot-toast'
import { TICKET_STATUSES, STATUS_LABELS } from '../../lib/constants'
import { Select, Label } from '../ui/Field'
import Button from '../ui/Button'

export default function TicketStatusUpdater({ ticket, technicians = [], onUpdate }) {
  const [status, setStatus] = useState(ticket.status)
  const [assignedTo, setAssignedTo] = useState(ticket.assigned_to ?? '')
  const [saving, setSaving] = useState(false)

  const dirty = status !== ticket.status || assignedTo !== (ticket.assigned_to ?? '')

  const handleSave = async () => {
    setSaving(true)
    try {
      const patch = { status }
      if (assignedTo) patch.assigned_to = assignedTo
      // moving off "new" without an explicit assignee still needs one
      if (status !== 'new' && !assignedTo && !ticket.assigned_to) {
        toast.error('Assign a technician before changing status')
        setSaving(false)
        return
      }
      await onUpdate(patch)
      toast.success('Ticket updated')
    } catch (err) {
      toast.error(err.message ?? 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="assignee">Assigned technician</Label>
        <Select id="assignee" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
          <option value="">Unassigned</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>{t.full_name}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="status">Status</Label>
        <Select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {TICKET_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </Select>
      </div>
      <Button size="sm" onClick={handleSave} loading={saving} disabled={!dirty} className="w-full">
        Save changes
      </Button>
    </div>
  )
}
