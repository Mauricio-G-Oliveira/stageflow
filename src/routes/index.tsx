import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { AuthLayout } from '../layouts/AuthLayout/AuthLayout'
import { DashboardLayout } from '../layouts/DashboardLayout/DashboardLayout'
import { LoginPage } from '../pages/Login/LoginPage'
import { DashboardPage } from '../pages/Dashboard/DashboardPage'
import { AgendaPage } from '../pages/Agenda/AgendaPage'
import { EventosPage } from '../pages/Eventos/EventosPage'
import { MusicosPage } from '../pages/Musicos/MusicosPage'
import { RepertorioPage } from '../pages/Repertorio/RepertorioPage'
import { OrcamentosPage } from '../pages/Orcamentos/OrcamentosPage'
import { ContratosPage } from '../pages/Contratos/ContratosPage'
import { PressKitPage } from '../pages/PressKit/PressKitPage'
import { LocadoraPage } from '../pages/Locadora/LocadoraPage'
import { ConfiguracoesPage } from '../pages/Configuracoes/ConfiguracoesPage'

// Protected Route wrapper: requires user to be logged in
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

// Admin-only Route wrapper: musicians and roadies can only access /agenda and /repertorio
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (user?.role !== 'admin') {
    return <Navigate to="/agenda" replace />
  }
  return <>{children}</>
}

// Public-only Route wrapper: redirects already logged-in users away from /login
function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/' : '/agenda'} replace />
  }
  return <>{children}</>
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        element={
          <PublicOnlyRoute>
            <AuthLayout />
          </PublicOnlyRoute>
        }
      >
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Protected Dashboard Routes - Dedicado para UMA banda só */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<AdminRoute><DashboardPage /></AdminRoute>} />
        <Route path="/agenda" element={<AgendaPage />} />
        <Route path="/eventos" element={<AdminRoute><EventosPage /></AdminRoute>} />
        <Route path="/musicos" element={<AdminRoute><MusicosPage /></AdminRoute>} />
        <Route path="/repertorio" element={<RepertorioPage />} />
        <Route path="/orcamentos" element={<AdminRoute><OrcamentosPage /></AdminRoute>} />
        <Route path="/contratos" element={<AdminRoute><ContratosPage /></AdminRoute>} />
        <Route path="/presskit" element={<AdminRoute><PressKitPage /></AdminRoute>} />
        <Route path="/equipamentos" element={<AdminRoute><LocadoraPage /></AdminRoute>} />
        <Route path="/locadora" element={<AdminRoute><LocadoraPage /></AdminRoute>} />
        <Route path="/configuracoes" element={<AdminRoute><ConfiguracoesPage /></AdminRoute>} />
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to="/agenda" replace />} />
    </Routes>
  )
}
