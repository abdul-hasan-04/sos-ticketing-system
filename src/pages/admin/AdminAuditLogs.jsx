import { useEffect, useState } from 'react'
import { ScrollText } from 'lucide-react'
import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import { supabase } from '../../lib/supabase'
import { formatDistanceToNow } from 'date-fns'

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('audit_logs')
      .select('*, actor:actor_id(id,full_name)')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        setLogs(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <DashboardLayout title="Audit logs">
      <Card className="divide-y divide-ink-100 dark:divide-ink-700">
        {loading && <p className="text-sm text-ink-400 p-4">Loading…</p>}
        {!loading && logs.length === 0 && <p className="text-sm text-ink-400 p-4">No activity recorded yet.</p>}
        {logs.map((log) => (
          <div key={log.id} className="flex items-start gap-3 px-4 py-3">
            <div className="h-8 w-8 rounded-lg bg-ink-100 dark:bg-ink-700 flex items-center justify-center shrink-0">
              <ScrollText size={14} className="text-ink-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-ink-800 dark:text-paper-100">
                <span className="font-medium">{log.actor?.full_name ?? 'System'}</span>{' '}
                <span className="text-ink-400 font-mono text-xs">{log.action}</span>
              </p>
              {log.metadata && (
                <p className="text-xs text-ink-300 font-mono truncate">{JSON.stringify(log.metadata)}</p>
              )}
              <p className="text-[11px] text-ink-300 mt-0.5">{formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}</p>
            </div>
          </div>
        ))}
      </Card>
    </DashboardLayout>
  )
}
