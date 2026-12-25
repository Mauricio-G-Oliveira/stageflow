import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  Users2,
  Music2,
  FileText,
  FileSpreadsheet,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldAlert,
  Volume2,
  Sun,
  Moon,
  Download,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../contexts/ThemeContext'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import { bandaConfigService } from '../../services/bandaConfigService'
import { Logo } from '../../components/Logo/Logo'
import { InstallPwaModal } from '../../components/InstallPwaModal'

export function DashboardLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { isInstalled } = usePwaInstall()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [installModalOpen, setInstallModalOpen] = useState(false)
  const bandaConfig = bandaConfigService.getConfig()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isAdmin = user?.role === 'admin'

  const allNavItems = [
    {
      to: '/',
      label: isAdmin ? 'Dashboard' : 'Início / Shows',
      icon: LayoutDashboard,
      end: true,
      adminOnly: false,
    },
    {
      to: '/agenda',
      label: 'Agenda de Shows',
      icon: CalendarDays,
      adminOnly: false,
    },
    {
      to: '/eventos',
      label: 'Shows & Eventos',
      icon: Calendar,
      adminOnly: true,
    },
    {
      to: '/musicos',
      label: 'Músicos & Equipe',
      icon: Users2,
      adminOnly: true,
    },
    {
      to: '/repertorio',
      label: 'Repertório & Letras',
      icon: Music2,
      adminOnly: false,
    },
    {
      to: '/orcamentos',
      label: 'Orçamentos',
      icon: FileSpreadsheet,
      badge: 'Clientes',
      adminOnly: true,
    },
    {
      to: '/contratos',
      label: 'Contratos',
      icon: FileText,
      adminOnly: true,
    },
    {
      to: '/presskit',
      label: 'Press Kit da Banda',
      icon: Sparkles,
      badge: 'Envio',
      adminOnly: true,
    },
    {
      to: '/equipamentos',
      label: 'Inventário de Som',
      icon: Volume2,
      badge: 'Patrimônio',
      adminOnly: true,
    },
    {
      to: '/configuracoes',
      label: 'Configurações',
      icon: Settings,
      adminOnly: true,
    },
  ]

  const navItems = allNavItems.filter((item) => !item.adminOnly || isAdmin)

  const userInitials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'SF'

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row transition-colors">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3.5 bg-slate-900/90 border-b border-slate-800 sticky top-0 z-30 backdrop-blur-md">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          {!isInstalled && (
            <button
              onClick={() => setInstallModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-semibold hover:text-white transition-colors"
              title="Instalar App no Celular"
            >
              <Download className="w-3.5 h-3.5 text-teal-400" />
              <span>Instalar</span>
            </button>
          )}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
            title="Alternar tema claro/escuro"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-teal-400" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Sidebar for Desktop & Mobile Overlay */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Branding */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <Logo size="md" />
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#0e6f5c] text-white shadow-sm shadow-[#0e6f5c]/25'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${
                      item.badge === 'Admin'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-teal-500/20 text-teal-300 border-teal-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Install App Promo Box in Sidebar */}
        {!isInstalled && (
          <div className="mx-3 mb-2 p-3 rounded-xl bg-gradient-to-br from-[#0e6f5c]/20 to-teal-900/10 border border-[#0e6f5c]/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-teal-400" /> App Mobile & PC
              </span>
              <span className="text-[10px] text-teal-300 font-bold uppercase tracking-wider bg-teal-500/20 px-1.5 py-0.5 rounded border border-teal-500/30">
                PWA
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mb-2 leading-relaxed">
              Instale o app direto no celular ou desktop.
            </p>
            <button
              onClick={() => setInstallModalOpen(true)}
              className="w-full py-1.5 px-3 rounded-lg bg-[#0e6f5c] hover:bg-[#128a73] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-all shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Instalar StageFlow
            </button>
          </div>
        )}

        {/* User Card & Logout in Sidebar Footer */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/50">
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0e6f5c] to-teal-500 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
              {userInitials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-teal-400 font-medium capitalize">
                  {user?.role === 'admin' ? 'Administrador' : user?.role}
                </span>
                {user?.role === 'admin' && (
                  <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
                )}
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Encerrar Sessão"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-xs"
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Desktop Top Header */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-slate-900/40 border-b border-slate-800/80 backdrop-blur-md">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="text-teal-400 font-extrabold">
                {bandaConfig.nomeBanda || 'StageFlow'}
              </span>
              <span className="text-slate-500 font-normal hidden lg:inline">
                {isAdmin ? '• Gestão da Banda' : '• Área do Integrante'}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Install App Button on Desktop */}
            {!isInstalled && (
              <button
                onClick={() => setInstallModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-xs font-semibold text-teal-300 hover:text-white transition-all shadow-xs"
                title="Instalar StageFlow no computador ou celular"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>Instalar App</span>
              </button>
            )}

            {/* Quick Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-all"
              title="Alternar tema claro/escuro"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-teal-400" />
                  <span>Modo Escuro</span>
                </>
              )}
            </button>

            <div className="text-right">
              <span className="text-xs font-semibold text-white block">{user?.name}</span>
              <span className="text-[11px] text-slate-400 block">
                {!user?.email || user.email.endsWith('@stageflow.local')
                  ? user?.role === 'admin'
                    ? 'Administrador'
                    : user?.role === 'roadie'
                      ? 'Roadie / Técnico'
                      : 'Músico'
                  : user.email}
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#0e6f5c] flex items-center justify-center text-white font-semibold text-xs shadow-sm">
              {userInitials}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 py-1.5 px-3 rounded-lg border border-slate-800 hover:border-red-500/30 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* Install PWA Modal */}
      <InstallPwaModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
      />
    </div>
  )
}
