import { useState, useEffect, type ReactNode } from 'react'
import { AuthContext } from './authContextInstance'
import type { User, UserWithPassword, LoginCredentials, NewUserPayload } from '../types/auth'
import { apiRequest, setStoredToken, getStoredToken } from '../services/apiClient'

const STORAGE_USERS_KEY = 'stageflow_users_v4'
const STORAGE_CURRENT_USER_KEY = 'stageflow_current_user_v4'

const DEFAULT_ADMIN: UserWithPassword = {
  id: 'usr-mauricio-admin',
  name: 'Mauricio G. Oliveira',
  email: 'mauriciogoulart.deoliveira37@gmail.com',
  password: '', // Autenticado com hash seguro no banco de dados na nuvem
  role: 'admin',
  phone: '',
  instrument: 'Direção Musical',
  createdAt: '2026-09-01T10:00:00.000Z',
  planType: 'isento_admin',
  subscriptionStatus: 'isento',
  monthlyFee: 0,
  expiresAt: '2099-12-31T23:59:59.000Z',
  lastPaymentDate: '2026-09-01T10:00:00.000Z',
  paymentStatus: 'pago',
}

interface CloudLoginResponse {
  token: string
  tokenType: string
  user: {
    id: string
    name: string
    email: string
    role: string
    phone?: string
    instrument?: string
    planType?: string
    subscriptionStatus?: string
    monthlyFee?: number
    expiresAt?: string
    lastPaymentDate?: string
    createdAt?: string
  }
}

interface CloudUserResponse {
  id: string
  name: string
  email: string
  role: string
  phone?: string
  instrument?: string
  planType?: string
  subscriptionStatus?: string
  monthlyFee?: number
  expiresAt?: string
  lastPaymentDate?: string
  createdAt?: string
}

function mapRole(rawRole?: string): User['role'] {
  const lower = (rawRole || 'musico').toLowerCase()
  if (lower === 'admin') return 'admin'
  if (lower === 'roadie') return 'roadie'
  if (lower === 'produtor') return 'produtor'
  return 'musico'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserWithPassword[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_USERS_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as UserWithPassword[]
        const updated = parsed.map((u) => {
          if (u.email.toLowerCase() === DEFAULT_ADMIN.email.toLowerCase()) {
            return {
              ...u,
              name: 'Mauricio G. Oliveira',
              password: u.password || '',
              role: 'admin' as const,
              planType: 'isento_admin' as const,
              subscriptionStatus: 'isento' as const,
              expiresAt: '2099-12-31T23:59:59.000Z',
            }
          }

          return {
            ...u,
            planType: 'isento_admin' as const,
            subscriptionStatus: 'isento' as const,
            monthlyFee: 0,
            expiresAt: '2099-12-31T23:59:59.000Z',
            paymentStatus: 'pago' as const,
          }
        })

        const hasAdmin = updated.some((u) => u.email.toLowerCase() === DEFAULT_ADMIN.email.toLowerCase())
        const finalList = hasAdmin ? updated : [DEFAULT_ADMIN, ...updated]
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(finalList))
        return finalList
      }
    } catch (e) {
      console.error('Erro ao ler usuários do localStorage:', e)
    }

    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify([DEFAULT_ADMIN]))
    return [DEFAULT_ADMIN]
  })

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_CURRENT_USER_KEY)
      if (stored) {
        return JSON.parse(stored) as User
      }
    } catch (e) {
      console.error('Erro ao ler sessão do localStorage:', e)
    }
    return null
  })

  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users))
    } catch (e) {
      console.error('Erro ao salvar usuários no localStorage:', e)
    }
  }, [users])

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(currentUser))
      } else {
        localStorage.removeItem(STORAGE_CURRENT_USER_KEY)
      }
    } catch (e) {
      console.error('Erro ao salvar sessão no localStorage:', e)
    }
  }, [currentUser])

  // Sincroniza lista de usuários com o banco PostgreSQL no Supabase quando logado como admin
  useEffect(() => {
    async function syncCloudUsers() {
      const token = getStoredToken()
      if (!token || currentUser?.role !== 'admin') return

      try {
        const cloudUsers = await apiRequest<CloudUserResponse[]>('/usuarios')
        if (Array.isArray(cloudUsers) && cloudUsers.length > 0) {
          setUsers((prev) => {
            const merged = [...prev]
            cloudUsers.forEach((cu) => {
              const existingIdx = merged.findIndex(
                (u) => u.email.toLowerCase() === cu.email.toLowerCase() || u.id === cu.id,
              )
              const mappedUser: UserWithPassword = {
                id: cu.id,
                name: cu.name,
                email: cu.email,
                password: '••••••••', // Senha protegida no hash
                role: mapRole(cu.role),
                phone: cu.phone,
                instrument: cu.instrument,
                createdAt: cu.createdAt || new Date().toISOString(),
                planType: 'isento_admin',
                subscriptionStatus: 'isento',
                monthlyFee: 0,
                expiresAt: cu.expiresAt || '2099-12-31T23:59:59.000Z',
                lastPaymentDate: cu.lastPaymentDate,
                paymentStatus: 'pago',
              }

              if (existingIdx >= 0) {
                merged[existingIdx] = {
                  ...merged[existingIdx],
                  ...mappedUser,
                  // Mantém senha local existente
                  password: merged[existingIdx].password || '',
                }
              } else {
                merged.push(mappedUser)
              }
            })
            return merged
          })
        }
      } catch (err) {
        console.warn('Backend na nuvem temporariamente indisponível para sincronização de usuários:', err)
      }
    }

    syncCloudUsers()
  }, [currentUser])

  const login = async ({ email, password }: LoginCredentials): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true)
    const normalizedIdentifier = email.trim().toLowerCase()

    // 1. Tenta autenticar diretamente na API Spring Boot na Nuvem (Render + Supabase)
    try {
      const cloudRes = await apiRequest<CloudLoginResponse>('/auth/login', {
        method: 'POST',
        data: {
          email: email.trim(),
          password: password,
        },
      })

      if (cloudRes && cloudRes.token && cloudRes.user) {
        setStoredToken(cloudRes.token)
        const cu = cloudRes.user
        const mappedUser: User = {
          id: cu.id,
          name: cu.name,
          email: cu.email,
          role: mapRole(cu.role),
          phone: cu.phone,
          instrument: cu.instrument,
          createdAt: cu.createdAt || new Date().toISOString(),
          planType: 'isento_admin',
          subscriptionStatus: 'isento',
          monthlyFee: 0,
          expiresAt: cu.expiresAt || '2099-12-31T23:59:59.000Z',
          lastPaymentDate: cu.lastPaymentDate,
          paymentStatus: 'pago',
        }

        setCurrentUser(mappedUser)
        setIsLoading(false)
        return { success: true }
      }
    } catch (cloudErr) {
      console.warn('Autenticação na nuvem indisponível ou falhou, testando credenciais locais:', cloudErr)
    }

    // 2. Fallback local / offline: aceita login por E-MAIL ou NOME
    const foundUser = users.find(
      (u) =>
        (u.email.toLowerCase() === normalizedIdentifier || u.name.trim().toLowerCase() === normalizedIdentifier) &&
        u.password === password,
    )

    setIsLoading(false)

    if (!foundUser) {
      return { success: false, error: 'Nome/e-mail ou senha inválidos. Verifique suas credenciais.' }
    }

    const { password: _pw, ...userWithoutPassword } = foundUser
    void _pw
    setCurrentUser(userWithoutPassword)
    return { success: true }
  }

  const logout = () => {
    setStoredToken(null)
    setCurrentUser(null)
  }

  const addUser = async (payload: NewUserPayload): Promise<{ success: boolean; error?: string }> => {
    const cleanName = payload.name.trim()
    if (!cleanName || !payload.password.trim()) {
      return { success: false, error: 'Nome e senha são campos obrigatórios.' }
    }

    if (payload.password.length < 4) {
      return { success: false, error: 'A senha deve ter no mínimo 4 caracteres.' }
    }

    const nameExists = users.some((u) => u.name.trim().toLowerCase() === cleanName.toLowerCase())
    if (nameExists) {
      return { success: false, error: 'Já existe um integrante cadastrado com este nome.' }
    }

    const slug = cleanName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '') || 'membro'

    const normalizedEmail = payload.email?.trim()
      ? payload.email.trim().toLowerCase()
      : `${slug}.${Math.random().toString(36).substring(2, 6)}@stageflow.local`

    const emailExists = users.some((u) => u.email.toLowerCase() === normalizedEmail)
    if (emailExists) {
      return { success: false, error: 'Já existe um usuário cadastrado com este e-mail.' }
    }

    const localId = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

    const newUser: UserWithPassword = {
      id: localId,
      name: cleanName,
      email: normalizedEmail,
      password: payload.password,
      role: payload.role,
      phone: payload.phone?.trim() || undefined,
      instrument: payload.instrument?.trim() || undefined,
      createdAt: new Date().toISOString(),
      planType: 'isento_admin',
      subscriptionStatus: 'isento',
      monthlyFee: 0,
      expiresAt: '2099-12-31T23:59:59.000Z',
      lastPaymentDate: new Date().toISOString(),
      paymentStatus: 'pago',
    }

    // 1. Adiciona na tela IMEDIATAMENTE
    setUsers((prev) => [...prev, newUser])

    // 2. Salva em segundo plano no Supabase via API
    apiRequest<CloudUserResponse>('/auth/register', {
      method: 'POST',
      data: {
        name: cleanName,
        email: payload.email?.trim() ? normalizedEmail : undefined,
        password: payload.password,
        role: payload.role.toUpperCase(),
        phone: payload.phone?.trim() || null,
        instrument: payload.instrument?.trim() || null,
        planType: 'ISENTO_ADMIN',
      },
    })
      .then((regRes) => {
        if (regRes && regRes.id) {
          setUsers((prev) =>
            prev.map((u) => (u.id === localId ? { ...u, id: regRes.id } : u)),
          )
        }
      })
      .catch((err) => {
        console.warn('Erro ao salvar no banco em segundo plano:', err)
      })

    return { success: true }
  }

  const removeUser = async (userId: string): Promise<{ success: boolean; error?: string }> => {
    if (currentUser?.id === userId) {
      return { success: false, error: 'Você não pode excluir o seu próprio usuário logado.' }
    }

    // 1. Remove da tela INSTANTANEAMENTE (0 milissegundos!)
    setUsers((prev) => prev.filter((u) => u.id !== userId))

    // 2. Apaga no banco de dados da nuvem em segundo plano
    apiRequest(`/usuarios/${userId}`, { method: 'DELETE' }).catch((err) => {
      console.warn('Não foi possível remover no backend da nuvem:', err)
    })

    return { success: true }
  }

  const extendAccess = async (userId: string, days = 30, fee?: number): Promise<{ success: boolean; error?: string }> => {
    const targetUser = users.find((u) => u.id === userId)
    if (!targetUser) {
      return { success: false, error: 'Usuário não encontrado.' }
    }

    const now = new Date()
    const currentExp = new Date(targetUser.expiresAt)
    const baseDate = currentExp > now ? currentExp : now
    baseDate.setDate(baseDate.getDate() + days)

    // 1. Atualiza na tela INSTANTANEAMENTE (0 milissegundos!)
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          return {
            ...u,
            subscriptionStatus: 'ativo',
            paymentStatus: 'pago',
            expiresAt: baseDate.toISOString(),
            lastPaymentDate: new Date().toISOString(),
            monthlyFee: fee !== undefined ? fee : u.monthlyFee,
          }
        }
        return u
      }),
    )

    if (currentUser?.id === userId) {
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              subscriptionStatus: 'ativo',
              paymentStatus: 'pago',
              expiresAt: baseDate.toISOString(),
              lastPaymentDate: new Date().toISOString(),
            }
          : null,
      )
    }

    // 2. Sincroniza em segundo plano no banco da nuvem
    apiRequest(`/usuarios/${userId}/renovar`, {
      method: 'POST',
      data: { dias: days },
    }).catch((err) => {
      console.warn('Não foi possível sincronizar renovação na nuvem:', err)
    })

    return { success: true }
  }

  const changePassword = async (userId: string, newPassword: string): Promise<{ success: boolean; error?: string }> => {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'A nova senha deve ter no mínimo 6 caracteres.' }
    }

    try {
      await apiRequest(`/usuarios/${userId}/senha`, {
        method: 'PATCH',
        data: { novaSenha: newPassword },
      })
    } catch (err) {
      console.warn('Não foi possível alterar a senha na nuvem:', err)
    }

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          return { ...u, password: newPassword }
        }
        return u
      }),
    )

    return { success: true }
  }

  const toggleUserStatus = async (userId: string): Promise<{ success: boolean; error?: string }> => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const nextStatus = u.subscriptionStatus === 'ativo' ? 'vencido' : 'ativo'
          return { ...u, subscriptionStatus: nextStatus }
        }
        return u
      }),
    )
    return { success: true }
  }

  const publicUsers: User[] = users.map((u) => {
    const copy = { ...u } as Partial<UserWithPassword>
    delete copy.password
    return copy as User
  })

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        users: publicUsers,
        isAuthenticated: !!currentUser,
        isLoading,
        login,
        logout,
        addUser,
        removeUser,
        extendAccess,
        changePassword,
        toggleUserStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
