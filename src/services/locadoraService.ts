import type {
  EquipamentoItem,
  NovoEquipamentoPayload,
  LocacaoEvento,
  NovaLocacaoPayload,
} from '../types/locadora'

const STORAGE_EQUIPAMENTOS_KEY = 'stageflow_locadora_equipamentos_v2'
const STORAGE_LOCACOES_KEY = 'stageflow_locadora_locacoes_v2'

export const locadoraService = {
  async listarEquipamentos(): Promise<EquipamentoItem[]> {
    try {
      const stored = localStorage.getItem(STORAGE_EQUIPAMENTOS_KEY)
      if (stored) {
        return JSON.parse(stored) as EquipamentoItem[]
      }
    } catch (e) {
      console.error('Erro ao listar equipamentos:', e)
    }
    localStorage.setItem(STORAGE_EQUIPAMENTOS_KEY, JSON.stringify([]))
    return []
  },

  async criarEquipamento(payload: NovoEquipamentoPayload): Promise<EquipamentoItem> {
    const list = await this.listarEquipamentos()
    const novo: EquipamentoItem = {
      ...payload,
      id: `eqp-${Date.now()}`,
    }
    const updated = [novo, ...list]
    localStorage.setItem(STORAGE_EQUIPAMENTOS_KEY, JSON.stringify(updated))
    return novo
  },

  async atualizarEquipamento(id: string, payload: Partial<EquipamentoItem>): Promise<EquipamentoItem | null> {
    const list = await this.listarEquipamentos()
    const index = list.findIndex((e) => e.id === id)
    if (index === -1) return null

    const updatedItem = { ...list[index], ...payload }
    list[index] = updatedItem
    localStorage.setItem(STORAGE_EQUIPAMENTOS_KEY, JSON.stringify(list))
    return updatedItem
  },

  async excluirEquipamento(id: string): Promise<boolean> {
    const list = await this.listarEquipamentos()
    const filtered = list.filter((e) => e.id !== id)
    localStorage.setItem(STORAGE_EQUIPAMENTOS_KEY, JSON.stringify(filtered))
    return true
  },

  async listarLocacoes(): Promise<LocacaoEvento[]> {
    try {
      const stored = localStorage.getItem(STORAGE_LOCACOES_KEY)
      if (stored) {
        return JSON.parse(stored) as LocacaoEvento[]
      }
    } catch (e) {
      console.error('Erro ao listar locações:', e)
    }
    localStorage.setItem(STORAGE_LOCACOES_KEY, JSON.stringify([]))
    return []
  },

  async criarLocacao(payload: NovaLocacaoPayload): Promise<LocacaoEvento> {
    const list = await this.listarLocacoes()
    const ano = new Date().getFullYear()
    const count = list.length + 1
    const numeroContrato = `LOC-${ano}-${String(count).padStart(3, '0')}`

    const nova: LocacaoEvento = {
      ...payload,
      id: `loc-${Date.now()}`,
      numeroContrato,
      createdAt: new Date().toISOString(),
    }

    const updated = [nova, ...list]
    localStorage.setItem(STORAGE_LOCACOES_KEY, JSON.stringify(updated))
    return nova
  },

  async atualizarStatusLocacao(id: string, status: LocacaoEvento['status']): Promise<boolean> {
    const list = await this.listarLocacoes()
    const index = list.findIndex((l) => l.id === id)
    if (index === -1) return false
    list[index].status = status
    localStorage.setItem(STORAGE_LOCACOES_KEY, JSON.stringify(list))
    return true
  },

  async excluirLocacao(id: string): Promise<boolean> {
    const list = await this.listarLocacoes()
    const filtered = list.filter((l) => l.id !== id)
    localStorage.setItem(STORAGE_LOCACOES_KEY, JSON.stringify(filtered))
    return true
  },
}
