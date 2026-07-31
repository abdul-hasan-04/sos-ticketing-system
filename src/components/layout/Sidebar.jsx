import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import {
  LayoutDashboard, Ticket, PlusCircle, Users, Building2, Tags,
  HardDrive, BarChart3, ScrollText, ClipboardList,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../lib/constants'
import sosLogo from '../../assets/sos-logo.png'

const employeeLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tickets/new', label: 'Report an issue', icon: PlusCircle },
  { to: '/tickets', label: 'My tickets', icon: Ticket },
]

const technicianLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tickets', label: 'Assigned to me', icon: ClipboardList },
  { to: '/tickets/queue', label: 'Unassigned queue', icon: Ticket },
  { to: '/equipment', label: 'Equipment', icon: HardDrive },
]

const adminLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tickets', label: 'All tickets', icon: Ticket },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/departments', label: 'Departments & sections', icon: Building2 },
  { to: '/admin/categories', label: 'Issue categories', icon: Tags },
  { to: '/equipment', label: 'Equipment', icon: HardDrive },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/audit-logs', label: 'Audit logs', icon: ScrollText },
]

const linksByRole = {
  [ROLES.EMPLOYEE]: employeeLinks,
  [ROLES.TECHNICIAN]: technicianLinks,
  [ROLES.ADMIN]: adminLinks,
}

export default function Sidebar() {
  const { role } = useAuth()
  const links = linksByRole[role] ?? employeeLinks

  return (
    <aside className="hidden md:flex flex-col w-64 shrink-0 border-r border-ink-100 dark:border-ink-700 bg-white dark:bg-ink-900 h-screen sticky top-0">
      <div className="flex items-center px-5 h-16 border-b border-ink-100 dark:border-ink-700">
        <img src={sosLogo} alt="SOS Children's Villages" className="h-10 w-auto max-w-full object-contain" />
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-scrub-50 dark:bg-scrub-950 text-scrub-700 dark:text-scrub-300'
                  : 'text-ink-500 dark:text-ink-300 hover:bg-paper-100 dark:hover:bg-ink-800'
              )
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-ink-100 dark:border-ink-700 text-[11px] text-ink-300">
        SOS Hospital ITSM v1.0
      </div>
    </aside>
  )
}
