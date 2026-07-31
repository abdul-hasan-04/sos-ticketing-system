import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { supabase } from '../../lib/supabase'

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([])
  const [sectionsByDept, setSectionsByDept] = useState({})
  const [expanded, setExpanded] = useState({})
  const [newDept, setNewDept] = useState('')
  const [newSection, setNewSection] = useState({})

  const fetchAll = async () => {
    const { data: depts } = await supabase.from('departments').select('*').order('name')
    const { data: sections } = await supabase.from('sections').select('*').order('name')
    setDepartments(depts ?? [])
    const grouped = {}
    ;(sections ?? []).forEach((s) => {
      grouped[s.department_id] = [...(grouped[s.department_id] ?? []), s]
    })
    setSectionsByDept(grouped)
  }

  useEffect(() => { fetchAll() }, [])

  const addDepartment = async (e) => {
    e.preventDefault()
    if (!newDept.trim()) return
    const { error } = await supabase.from('departments').insert({ name: newDept.trim() })
    if (error) return toast.error(error.message)
    setNewDept('')
    fetchAll()
  }

  const deleteDepartment = async (id, name) => {
    const sectionCount = (sectionsByDept[id] ?? []).length
    const warning = sectionCount > 0
      ? `Delete "${name}"? This will also permanently delete its ${sectionCount} section${sectionCount === 1 ? '' : 's'}. This can't be undone.`
      : `Delete "${name}"? This can't be undone.`
    if (!window.confirm(warning)) return
    const { error } = await supabase.from('departments').delete().eq('id', id)
    if (error) return toast.error(error.message)
    toast.success(`"${name}" deleted`)
    fetchAll()
  }

  const addSection = async (deptId) => {
    const name = newSection[deptId]?.trim()
    if (!name) return
    const { error } = await supabase.from('sections').insert({ department_id: deptId, name })
    if (error) return toast.error(error.message)
    setNewSection((s) => ({ ...s, [deptId]: '' }))
    fetchAll()
  }

  const deleteSection = async (id, name) => {
    if (!window.confirm(`Delete section "${name}"? This can't be undone.`)) return
    const { error } = await supabase.from('sections').delete().eq('id', id)
    if (error) return toast.error(error.message)
    toast.success(`"${name}" deleted`)
    fetchAll()
  }

  return (
    <DashboardLayout title="Departments & sections">
      <Card className="p-4 mb-5">
        <form onSubmit={addDepartment} className="flex gap-2 max-w-md">
          <Input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="New department name" />
          <Button type="submit" icon={Plus} size="md">Add</Button>
        </form>
      </Card>

      <div className="space-y-3">
        {departments.map((d) => {
          const isOpen = expanded[d.id]
          const sections = sectionsByDept[d.id] ?? []
          return (
            <Card key={d.id} className="p-4">
              <div className="flex items-center justify-between">
                <button onClick={() => setExpanded((s) => ({ ...s, [d.id]: !s[d.id] }))} className="flex items-center gap-2 font-display font-semibold text-ink-900 dark:text-paper-100">
                  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  {d.name}
                  <span className="text-xs font-normal text-ink-400">({sections.length} sections)</span>
                </button>
                <button onClick={() => deleteDepartment(d.id, d.name)} className="text-ink-300 hover:text-crit-500" title="Delete department">
                  <Trash2 size={15} />
                </button>
              </div>

              {isOpen && (
                <div className="mt-3 pl-6 space-y-2">
                  {sections.map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-sm py-1.5 border-b border-ink-100 dark:border-ink-700 last:border-0">
                      <span className="text-ink-600 dark:text-ink-200">{s.name}</span>
                      <button onClick={() => deleteSection(s.id, s.name)} className="text-ink-300 hover:text-crit-500" title="Delete section">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={newSection[d.id] ?? ''}
                      onChange={(e) => setNewSection((s) => ({ ...s, [d.id]: e.target.value }))}
                      placeholder="New section name"
                      className="!py-1.5 text-sm"
                    />
                    <Button size="sm" variant="secondary" onClick={() => addSection(d.id)}>Add</Button>
                  </div>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </DashboardLayout>
  )
}
