import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Plus, Trash2, Tags } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { supabase } from '../../lib/supabase'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [name, setName] = useState('')

  const fetchCategories = async () => {
    const { data } = await supabase.from('issue_categories').select('*').order('name')
    setCategories(data ?? [])
  }

  useEffect(() => { fetchCategories() }, [])

  const addCategory = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const { error } = await supabase.from('issue_categories').insert({ name: name.trim() })
    if (error) return toast.error(error.message)
    setName('')
    fetchCategories()
  }

  const deleteCategory = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"? This can't be undone.`)) return
    const { error } = await supabase.from('issue_categories').delete().eq('id', id)
    if (error) return toast.error(error.message)
    toast.success(`"${name}" deleted`)
    fetchCategories()
  }

  return (
    <DashboardLayout title="Issue categories">
      <Card className="p-4 mb-5">
        <form onSubmit={addCategory} className="flex gap-2 max-w-md">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. VPN Issue" />
          <Button type="submit" icon={Plus}>Add</Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((c) => (
          <Card key={c.id} className="p-4 flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium text-ink-800 dark:text-paper-100">
              <Tags size={15} className="text-scrub-600" /> {c.name}
            </span>
            <button onClick={() => deleteCategory(c.id)} className="text-ink-300 hover:text-crit-500">
              <Trash2 size={15} />
            </button>
          </Card>
        ))}
      </div>
    </DashboardLayout>
  )
}
