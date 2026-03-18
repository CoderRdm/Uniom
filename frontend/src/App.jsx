import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Sidebar        from './components/Sidebar'
import LoginPage      from './pages/LoginPage'
import DashboardPage  from './pages/DashboardPage'
import UsersPage      from './pages/UsersPage'
import UserDetailPage from './pages/UserDetailPage'
import AlertsPage     from './pages/AlertsPage'
import SimulatePage   from './pages/SimulatePage'

function ProtectedLayout({ children }) {
  const { user, loading } = useAuth()

  if (loading) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: 'var(--muted)', fontFamily: 'var(--font-mono)',
    }}>
      Initialising…
    </div>
  )

  if (!user) return <Navigate to="/login" replace />

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }} className="scanline">
      <Sidebar />
      <main style={{ marginLeft: 220, minHeight: '100vh' }} className="grid-bg">
        {children}
      </main>
    </div>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login"     element={<LoginPage />} />
      <Route path="/"          element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />
      <Route path="/users"     element={<ProtectedLayout><UsersPage /></ProtectedLayout>} />
      <Route path="/users/:id" element={<ProtectedLayout><UserDetailPage /></ProtectedLayout>} />
      <Route path="/alerts"    element={<ProtectedLayout><AlertsPage /></ProtectedLayout>} />
      <Route path="/simulate"  element={<ProtectedLayout><SimulatePage /></ProtectedLayout>} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}