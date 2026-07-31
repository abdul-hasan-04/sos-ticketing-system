import { useEffect, useMemo, useState } from 'react'
import { Ticket, Users, AlertTriangle, Clock } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import DashboardLayout from '../../components/layout/DashboardLayout'
import StatCard from '../../components/ui/StatCard'
import Card from '../../components/ui/Card'
import { supabase } from '../../lib/supabase'
import { STATUS_LABELS } from '../../lib/constants'

const COLORS = ['#8a9bad', '#17a8de', '#e0912f', '#e0912f', '#4cc2ec', '#0093d0', '#5c7086']

export default function AdminDashboard() {
  const [tickets, setTickets] = useState([])
  const [userCount, setUserCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const [{ data: t }, { count }] = await Promise.all([
        supabase.from('tickets').select('id,status,priority,category_id,category:category_id(name),created_at'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
      ])
      setTickets(t ?? [])
      setUserCount(count ?? 0)
      setLoading(false)
    })()
  }, [])

  const statusData = useMemo(() => {
    const counts = {}
    tickets.forEach((t) => { counts[t.status] = (counts[t.status] ?? 0) + 1 })
    return Object.entries(counts).map(([status, value]) => ({ name: STATUS_LABELS[status] ?? status, value }))
  }, [tickets])

  const categoryData = useMemo(() => {
    const counts = {}
    tickets.forEach((t) => {
      const name = t.category?.name ?? 'Uncategorized'
      counts[name] = (counts[name] ?? 0) + 1
    })
    return Object.entries(counts).map(([name, count]) => ({ name, count }))
  }, [tickets])

  const open = tickets.filter((t) => !['resolved', 'closed'].includes(t.status))
  const critical = tickets.filter((t) => t.priority === 'critical' && !['resolved', 'closed'].includes(t.status))

  return (
    <DashboardLayout title="Admin overview">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total tickets" value={tickets.length} icon={Ticket} />
        <StatCard label="Open" value={open.length} icon={Clock} tone="amber" />
        <StatCard label="Critical open" value={critical.length} icon={AlertTriangle} tone="crit" />
        <StatCard label="Users" value={userCount} icon={Users} tone="scrub" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-4">Tickets by status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 justify-center">
            {statusData.map((s, i) => (
              <span key={s.name} className="flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-300">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display font-semibold text-ink-900 dark:text-paper-100 mb-4">Tickets by category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-ink-100 dark:stroke-ink-700" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0093d0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
