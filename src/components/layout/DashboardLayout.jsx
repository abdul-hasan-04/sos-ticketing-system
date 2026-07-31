import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function DashboardLayout({ title, children }) {
  return (
    <div className="flex min-h-screen bg-paper-50 dark:bg-ink-950">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <Topbar title={title} />
        <main className="p-4 md:p-6 max-w-6xl mx-auto">{children}</main>
      </div>
    </div>
  )
}
