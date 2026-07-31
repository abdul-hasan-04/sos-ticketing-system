import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Plus, HardDrive, Search } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { Input, Select, Label } from '../../components/ui/Field'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../lib/constants'

export default function Equipment() {
  const { role } = useAuth()
  const [equipment, setEquipment] = useState([])
  const [departments, setDepartments] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [historyFor, setHistoryFor] = useState(null)
  const [history, setHistory] = useState([])
  const [form, setForm] = useState({ name: '', type: '', asset_tag: '', department_id: '', serial_number: '' })

  const fetchEquipment = async () => {
    const { data } = await supabase.from('equipment').select('*, department:department_id(id,name)').order('name')
    setEquipment(data ?? [])
  }

  useEffect(() => {
    fetchEquipment()
    supabase.from('departments').select('*').order('name').then(({ data }) => setDepartments(data ?? []))
  }, [])

  const addEquipment = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.type.trim()) return toast.error('Name and type are required')
    const payload = { ...form }
    Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null })
    const { error } = await supabase.from('equipment').insert(payload)
    if (error) return toast.error(error.message)
    toast.success('Equipment added')
    setForm({ name: '', type: '', asset_tag: '', department_id: '', serial_number: '' })
    setShowModal(false)
    fetchEquipment()
  }

  const viewHistory = async (eq) => {
    setHistoryFor(eq)
    const { data } = await supabase
      .from('tickets')
      .select('id,ticket_number,title,status,created_at')
      .eq('equipment_id', eq.id)
      .order('created_at', { ascending: false })
    setHistory(data ?? [])
  }

  const filtered = equipment.filter((eq) =>
    eq.name.toLowerCase().includes(search.toLowerCase()) || (eq.asset_tag ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <DashboardLayout title="Equipment">
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search equipment or asset tag…" className="pl-9" />
        </div>
        {role === ROLES.ADMIN && (
          <Button icon={Plus} onClick={() => setShowModal(true)}>Add equipment</Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((eq) => (
          <Card key={eq.id} className="p-4 cursor-pointer hover:border-scrub-300 dark:hover:border-scrub-600 transition-colors" onClick={() => viewHistory(eq)}>
            <div className="flex items-center gap-2 mb-1">
              <HardDrive size={16} className="text-scrub-600" />
              <span className="font-medium text-ink-800 dark:text-paper-100">{eq.name}</span>
            </div>
            <p className="text-xs text-ink-400">{eq.type} {eq.asset_tag ? `· ${eq.asset_tag}` : ''}</p>
            <p className="text-xs text-ink-300 mt-1">{eq.department?.name ?? 'Unassigned department'}</p>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-sm text-ink-400 col-span-full text-center py-10">No equipment found.</p>}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Add equipment">
        <form onSubmit={addEquipment} className="space-y-3">
          <div>
            <Label htmlFor="eqname">Name</Label>
            <Input id="eqname" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Reception desktop #3" />
          </div>
          <div>
            <Label htmlFor="eqtype">Type</Label>
            <Input id="eqtype" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} placeholder="PC, Printer, Router…" />
          </div>
          <div>
            <Label htmlFor="eqtag">Asset tag</Label>
            <Input id="eqtag" value={form.asset_tag} onChange={(e) => setForm((f) => ({ ...f, asset_tag: e.target.value }))} placeholder="SOS-EQ-0012" />
          </div>
          <div>
            <Label htmlFor="eqdept">Department</Label>
            <Select id="eqdept" value={form.department_id} onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))}>
              <option value="">Select…</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </div>
          <Button type="submit" className="w-full">Add equipment</Button>
        </form>
      </Modal>

      <Modal open={!!historyFor} onClose={() => setHistoryFor(null)} title={historyFor ? `${historyFor.name} — history` : ''}>
        <div className="space-y-2">
          {history.length === 0 && <p className="text-sm text-ink-400">No tickets logged against this equipment.</p>}
          {history.map((t) => (
            <div key={t.id} className="flex items-center justify-between text-sm border-b border-ink-100 dark:border-ink-700 py-2 last:border-0">
              <div>
                <p className="font-medium text-ink-800 dark:text-paper-100">{t.title}</p>
                <p className="text-xs font-mono text-ink-400">{t.ticket_number}</p>
              </div>
              <span className="text-xs text-ink-300 capitalize">{t.status}</span>
            </div>
          ))}
        </div>
      </Modal>
    </DashboardLayout>
  )
}
