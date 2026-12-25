import type { Musico, NovoMusicoPayload } from '../types/musico'
import { apiRequest } from './apiClient'

const STORAGE_KEY = 'stageflow_equipe_banda_v4'

interface BackendMusico {
  id: string
  nome: string
  instrumento?: string
  telefone?: string
  email?: string
  cachePadrao?: number
  chavePix?: string
  ativo?: boolean
  categoria?: string
  createdAt?: string
}

function fromBackend(b: BackendMusico): Musico {
  const cat = b.categoria === 'tecnico' ? 'tecnico' : 'musico'
  return {
    id: b.id,
    nome: b.nome,
    categoria: cat,
    instrumentoPrincipal: b.instrumento || (cat === 'tecnico' ? 'Roadie / Apoio' : 'Músico'),
    tipoVinculo: cat === 'tecnico' ? 'apoio' : 'fixo',
    telefone: b.telefone || '',
    email: b.email || undefined,
    chavePix: b.chavePix || undefined,
    cachePadrao: Number(b.cachePadrao || 0),
    status: b.ativo === false ? 'inativo' : 'ativo',
    createdAt: b.createdAt || new Date().toISOString(),
    updatedAt: b.createdAt || new Date().toISOString(),
  }
}

function toBackend(p: Partial<NovoMusicoPayload>) {
  return {
    nome: p.nome,
    instrumento: p.instrumentoPrincipal,
    telefone: p.telefone || '',
    email: p.email || null,
    cachePadrao: p.cachePadrao ?? 0,
    chavePix: p.chavePix || null,
    ativo: p.status !== 'inativo',
    categoria: p.categoria || 'musico',
  }
}

class MusicoService {
  private getStorage(): Musico[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) return JSON.parse(data)
    } catch (e) {
      console.error('Erro ao ler equipe do cache:', e)
    }
    return []
  }

  private setStorage(equipe: Musico[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(equipe))
    } catch (e) {
      console.error('Erro ao salvar equipe no cache:', e)
    }
  }

  async listarTodos(): Promise<Musico[]> {
    try {
      const data = await apiRequest<BackendMusico[]>('/musicos')
      const mapped = data.map(fromBackend)
      this.setStorage(mapped)
      return mapped
    } catch (e) {
      console.warn('Falha ao buscar músicos do servidor, usando cache local:', e)
      return this.getStorage()
    }
  }

  async buscarPorId(id: string): Promise<Musico | null> {
    const list = await this.listarTodos()
    return list.find((m) => m.id === id) || null
  }

  async criar(payload: NovoMusicoPayload): Promise<Musico> {
    const created = await apiRequest<BackendMusico>('/musicos', {
      method: 'POST',
      data: toBackend(payload),
    })
    const mapped = fromBackend(created)
    const list = this.getStorage()
    this.setStorage([...list, mapped])
    return mapped
  }

  async atualizar(id: string, payload: Partial<NovoMusicoPayload>): Promise<Musico | null> {
    const list = this.getStorage()
    const existing = list.find((m) => m.id === id)
    const merged = existing ? { ...existing, ...payload } : payload

    const updated = await apiRequest<BackendMusico>(`/musicos/${id}`, {
      method: 'PUT',
      data: toBackend(merged),
    })
    const mapped = fromBackend(updated)
    this.setStorage(list.map((m) => (m.id === id ? mapped : m)))
    return mapped
  }

  async excluir(id: string): Promise<boolean> {
    await apiRequest(`/musicos/${id}`, { method: 'DELETE' })
    const list = this.getStorage()
    this.setStorage(list.filter((m) => m.id !== id))
    return true
  }
}

export const musicoService = new MusicoService()
