import { useState, type FormEvent } from 'react'
import {
  UserPlus,
  Trash2,
  Phone,
  AlertCircle,
  CheckCircle2,
  X,
  Search,
  Copy,
  Check,
  ShieldCheck,
  Lock,
  Loader2,
  Users,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import type { UserRole } from '../../types/auth'
import { Button } from '../../components/Button/Button'
import { Input } from '../../components/Input/Input'

export function UsuariosPage() {
  const { users, user: currentUser, addUser, removeUser } = useAuth()
  const isAdmin = currentUser?.role === 'admin'

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'musico' | 'roadie'>('all')

  // Form state
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('musico')
  const [instrument, setInstrument] = useState('')
  const [phone, setPhone] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null)

  const notify = (msg: string) => {
    setSuccessMessage(msg)
    setTimeout(() => setSuccessMessage(null), 3500)
  }

  const handleOpenModal = () => {
    setName('')
    setPassword('')
    setRole('musico')
    setInstrument('')
    setPhone('')
    setFormError(null)
    setIsModalOpen(true)
  }

  const handleAddUser = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setFormError(null)
    setIsSubmitting(true)

    try {
      const res = await addUser({
        name,
        password,
        role,
        instrument,
        phone,
      })

      if (res.success) {
        setIsModalOpen(false)
        notify(`Acesso vitalício criado para ${name}!`)
      } else {
        setFormError(res.error || 'Erro ao criar usuário.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveUser = async (id: string, userName: string) => {
    if (!window.confirm(`Remover o acesso de "${userName}" da banda?`)) return
    const res = await removeUser(id)
    if (res.success) {
      notify(`Acesso de ${userName} removido.`)
    } else if (res.error) {
      alert(res.error)
    }
  }

  const handleCopyAccess = (u: (typeof users)[0] & { password?: string }) => {
    const appUrl = window.location.origin + window.location.pathname
    const pwdInfo = u.password && u.password !== '••••••••' ? u.password : '(use a senha informada pelo admin)'
    const text = `🎸 *Acesso ao StageFlow*

Olá ${u.name}! Segue seu acesso ao sistema da banda (vitalício):
🔗 *Link:* ${appUrl}
👤 *Login (Nome):* ${u.name}
🔑 *Senha:* ${pwdInfo}

Qualquer dúvida me chama!`
    navigator.clipboard.writeText(text)
    setCopiedUserId(u.id)
    notify(`Dados de acesso de ${u.name} copiados para o WhatsApp!`)
    setTimeout(() => setCopiedUserId(null), 3000)
  }

  const filteredUsers = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.instrument || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchRole = roleFilter === 'all' || u.role === roleFilter
    return matchSearch && matchRole
  })

  const roleLabel = (r: UserRole) => {
    if (r === 'admin') return 'Admin'
    if (r === 'roadie') return 'Roadie'
    if (r === 'produtor') return 'Produtor'
    return 'Músico'
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-400" />
            Acessos da Banda (Músicos & Roadie)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Acesso vitalício enquanto estiver na banda. Músicos e roadie visualizam tudo, apenas o admin edita.
          </p>
        </div>

        {isAdmin ? (
          <Button variant="primary" size="sm" onClick={handleOpenModal} leftIcon={<UserPlus className="w-4 h-4" />}>
            Novo Acesso (Nome e Senha)
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Somente visualização
          </span>
        )}
      </div>

      {successMessage && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nome ou instrumento..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:ring-2 focus:ring-[#0e6f5c] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(['all', 'admin', 'musico', 'roadie'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setRoleFilter(f)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                roleFilter === f
                  ? 'bg-[#0e6f5c] text-white'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {f === 'all' ? 'Todos' : roleLabel(f)}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredUsers.map((u) => {
          const isMe = currentUser?.id === u.id
          return (
            <div
              key={u.id}
              className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <strong className="text-sm text-white truncate">{u.name}</strong>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                      u.role === 'admin'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : u.role === 'roadie'
                        ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                        : 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                    }`}
                  >
                    {roleLabel(u.role)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <ShieldCheck className="w-3 h-3" />
                    Vitalício
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  {u.instrument && <span>{u.instrument}</span>}
                  {u.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {u.phone}
                    </span>
                  )}
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleCopyAccess(u as (typeof users)[0] & { password?: string })}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
                    title="Copiar nome, senha e link para WhatsApp"
                  >
                    {copiedUserId === u.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-teal-400" />
                    )}
                    <span className="hidden sm:inline">Copiar Acesso</span>
                  </button>

                  {!isMe && u.role !== 'admin' && (
                    <button
                      onClick={() => handleRemoveUser(u.id, u.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Remover acesso da banda"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Add User Modal */}
      {isModalOpen && isAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl text-slate-100 max-h-[82vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Novo Acesso da Banda</h3>
            <p className="text-xs text-slate-400 mb-5">
              Crie apenas com Nome e Senha simples. O acesso é vitalício até você remover.
            </p>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-4">
              <Input
                label="Nome (será o login)"
                placeholder="Ex: João Guitarra"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="Senha Simples"
                type="text"
                placeholder="Mínimo 4 caracteres (ex: banda123)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Função na Banda
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('musico')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      role === 'musico'
                        ? 'bg-[#0e6f5c] border-[#0e6f5c] text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Músico (Somente leitura)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('roadie')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      role === 'roadie'
                        ? 'bg-[#0e6f5c] border-[#0e6f5c] text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Roadie (Somente leitura)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Instrumento / Função (Opcional)"
                  placeholder="Ex: Guitarra / Roadie"
                  value={instrument}
                  onChange={(e) => setInstrument(e.target.value)}
                />

                <Input
                  label="WhatsApp (Opcional)"
                  placeholder="(11) 99999-9999"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <Button variant="primary" size="md" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar Acesso'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
