import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { NotificationsProvider } from './context/NotificationsContext'
import ProtectedRoute from './routes/ProtectedRoute'
import RoleRoute from './routes/RoleRoute'
import { ROLES } from './lib/constants'

import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'

import EmployeeDashboard from './pages/employee/EmployeeDashboard'
import TechnicianDashboard from './pages/technician/TechnicianDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'

import TicketList from './pages/shared/TicketList'
import TicketDetail from './pages/shared/TicketDetail'
import NewTicket from './pages/shared/NewTicket'

import AdminUsers from './pages/admin/AdminUsers'
import AdminDepartments from './pages/admin/AdminDepartments'
import AdminCategories from './pages/admin/AdminCategories'
import AdminAuditLogs from './pages/admin/AdminAuditLogs'
import Equipment from './pages/admin/Equipment'

function RoleHome() {
  const { role } = useAuth()
  if (role === ROLES.ADMIN) return <AdminDashboard />
  if (role === ROLES.TECHNICIAN) return <TechnicianDashboard />
  return <EmployeeDashboard />
}

function RoleTicketList() {
  const { role } = useAuth()
  if (role === ROLES.ADMIN) return <TicketList mode="all" title="All tickets" />
  if (role === ROLES.TECHNICIAN) return <TicketList mode="assigned" title="Assigned to me" />
  return <TicketList mode="mine" title="My tickets" />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationsProvider>
        <BrowserRouter>
          <Toaster position="top-right" toastOptions={{ style: { fontSize: '13px' } }} />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<RoleHome />} />
              <Route path="/tickets" element={<RoleTicketList />} />
              <Route path="/tickets/queue" element={<TicketList mode="queue" title="Unassigned queue" />} />
              <Route path="/tickets/new" element={<NewTicket />} />
              <Route path="/tickets/:id" element={<TicketDetail />} />

              <Route element={<RoleRoute allow={[ROLES.ADMIN, ROLES.TECHNICIAN]} />}>
                <Route path="/equipment" element={<Equipment />} />
              </Route>

              <Route element={<RoleRoute allow={[ROLES.ADMIN]} />}>
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/departments" element={<AdminDepartments />} />
                <Route path="/admin/categories" element={<AdminCategories />} />
                <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
                <Route path="/admin/analytics" element={<AdminDashboard />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </NotificationsProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
