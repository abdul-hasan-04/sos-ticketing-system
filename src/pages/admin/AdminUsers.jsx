import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Shield, Search } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import Avatar from '../../components/ui/Avatar'
import { Input, Select } from '../../components/ui/Field'
import { supabase } from '../../lib/supabase'
import { ROLES, ROLE_LABELS } from '../../lib/constants'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchUsers = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('profiles')
      .select('*, department:department_id(id,name)')
      .order('created_at', { ascending: false })
    setUsers(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchUsers()
    supabase.from('departments').select('*').order('name').then(({ data }) => setDepartments(data ?? []))
  }, [])

  const updateRole = async (id, role) => {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
    if (error) return toast.error(error.message)
    toast.success('Role updated')
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)))
  }

  const updateDepartment = async (id, department_id) => {
    const { error } = await supabase.from('profiles').update({ department_id: department_id || null }).eq('id', id)
    if (error) return toast.error(error.message)
    fetchUsers()
  }

  const toggleActive = async (id, is_active) => {
    const { error } = await supabase.from('profiles').update({ is_active: !is_active }).eq('id', id)
    if (error) return toast.error(error.message)
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, is_active: !is_active } : u)))
  }

  const filtered = users.filter((u) => u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))

  return (
    <DashboardLayout title="Users">
      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email…" className="pl-9" />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-paper-100 dark:bg-ink-900 text-ink-400 text-xs uppercase">
              <tr>
                <th className="text-left font-medium px-4 py-3">User</th>
                <th className="text-left font-medium px-4 py-3">Role</th>
                <th className="text-left font-medium px-4 py-3">Department</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {!loading && filtered.map((u) => (
                <tr key={u.id} className="border-t border-ink-100 dark:border-ink-700">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.full_name} size="sm" />
                      <div>
                        <p className="font-medium text-ink-800 dark:text-paper-100">{u.full_name}</p>
                        <p className="text-xs text-ink-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Select value={u.role} onChange={(e) => updateRole(u.id, e.target.value)} className="!w-40 !py-1.5">
                      {Object.values(ROLES).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <Select value={u.department_id ?? ''} onChange={(e) => updateDepartment(u.id, e.target.value)} className="!w-44 !py-1.5">
                      <option value="">—</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(u.id, u.is_active)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        u.is_active ? 'bg-scrub-50 dark:bg-scrub-950 text-scrub-700 dark:text-scrub-300' : 'bg-crit-100 dark:bg-ink-700 text-crit-600'
                      }`}
                    >
                      <Shield size={11} /> {u.is_active ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && <p className="text-sm text-ink-400 p-4">Loading users…</p>}
      </Card>
    </DashboardLayout>
  )
}
