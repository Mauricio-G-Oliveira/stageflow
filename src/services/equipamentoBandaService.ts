import type { CategoriaEquipamentoBanda, EquipamentoBanda, NovoEquipamentoBandaPayload } from '../types/equipamentoBanda'
import { apiRequest } from './apiClient'

const STORAGE_KEY = 'stageflow_equipamentos_banda_v2'

interface BackendEquipamentoBanda {
  id: string
  nome: string
  categoria: string
  marcaModelo?: string
  quantidade: number
  valorPago: number
  dataCompra: string
  formaPagamento?: string
  quemPagou?: string
  observacoes?: string
  createdAt?: string
}

function fromBackend(b: BackendEquipamentoBanda): EquipamentoBanda {
  return {
    id: b.id,
    nome: b.nome,
    categoria: (b.categoria || 'outros') as CategoriaEquipamentoBanda,
    marcaModelo: b.marcaModelo || undefined,
    quantidade: b.quantidade ?? 1,
    valorPago: Number(b.valorPago || 0),
    dataCompra: b.dataCompra || new Date().toISOString().split('T')[0],
    formaCompra: b.formaPagamento || '',
    quemPagou: b.quemPagou || '',
    estado: 'bom',
    observacoes: b.observacoes || undefined,
    createdAt: b.createdAt || new Date().toISOString(),
    updatedAt: b.createdAt || new Date().toISOString(),
  }
}

function toBackend(p: Partial<NovoEquipamentoBandaPayload>) {
  return {
    nome: p.nome,
    categoria: p.categoria || 'outros',
    marcaModelo: p.marcaModelo || null,
    quantidade: p.quantidade ?? 1,
    valorPago: p.valorPago ?? 0,
    dataCompra: p.dataCompra || new Date().toISOString().split('T')[0],
    formaPagamento: p.formaCompra || '',
    quemPagou: p.quemPagou || '',
    observacoes: p.observacoes || null,
  }
}

class EquipamentoBandaService {
  private getStorage(): EquipamentoBanda[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) return JSON.parse(data)
    } catch (e) {
      console.error('Erro ao ler inventário do cache:', e)
    }
    return []
  }

  private setStorage(items: EquipamentoBanda[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch (e) {
      console.error('Erro ao salvar inventário no cache:', e)
    }
  }

  async listarTodos(): Promise<EquipamentoBanda[]> {
    try {
      const data = await apiRequest<BackendEquipamentoBanda[]>('/equipamentos')
      const mapped = data.map(fromBackend)
      this.setStorage(mapped)
      return mapped
    } catch (e) {
      console.warn('Falha ao buscar equipamentos do servidor, usando cache local:', e)
      return this.getStorage()
    }
  }

  async criar(payload: NovoEquipamentoBandaPayload): Promise<EquipamentoBanda> {
    const created = await apiRequest<BackendEquipamentoBanda>('/equipamentos', {
      method: 'POST',
      data: toBackend(payload),
    })
    const mapped = fromBackend(created)
    const list = this.getStorage()
    this.setStorage([mapped, ...list])
    return mapped
  }

  async atualizar(id: string, payload: Partial<NovoEquipamentoBandaPayload>): Promise<EquipamentoBanda | null> {
    const list = this.getStorage()
    const existing = list.find((e) => e.id === id)
    const merged = existing ? { ...existing, ...payload } : payload

    const updated = await apiRequest<BackendEquipamentoBanda>(`/equipamentos/${id}`, {
      method: 'PUT',
      data: toBackend(merged),
    })
    const mapped = fromBackend(updated)
    this.setStorage(list.map((e) => (e.id === id ? mapped : e)))
    return mapped
  }

  async excluir(id: string): Promise<boolean> {
    await apiRequest(`/equipamentos/${id}`, { method: 'DELETE' })
    const list = this.getStorage()
    this.setStorage(list.filter((e) => e.id !== id))
    return true
  }
}

export const equipamentoBandaService = new EquipamentoBandaService()
