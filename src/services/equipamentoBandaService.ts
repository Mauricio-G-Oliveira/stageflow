import type { EquipamentoBanda, NovoEquipamentoBandaPayload } from '../types/equipamentoBanda'

const STORAGE_KEY = 'stageflow_equipamentos_banda_v2'

class EquipamentoBandaService {
  private getStorage(): EquipamentoBanda[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) {
        return JSON.parse(data)
      }
    } catch (e) {
      console.error('Erro ao ler inventário do localStorage:', e)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    return []
  }

  private setStorage(items: EquipamentoBanda[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch (e) {
      console.error('Erro ao salvar inventário no localStorage:', e)
    }
  }

  async listarTodos(): Promise<EquipamentoBanda[]> {
    return this.getStorage()
  }

  async criar(payload: NovoEquipamentoBandaPayload): Promise<EquipamentoBanda> {
    const list = this.getStorage()
    const now = new Date().toISOString()
    const novo: EquipamentoBanda = {
      ...payload,
      id: `eqp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    }
    const updated = [novo, ...list]
    this.setStorage(updated)
    return novo
  }

  async atualizar(id: string, payload: Partial<NovoEquipamentoBandaPayload>): Promise<EquipamentoBanda | null> {
    const list = this.getStorage()
    const index = list.findIndex((e) => e.id === id)
    if (index === -1) return null

    const updated: EquipamentoBanda = {
      ...list[index],
      ...payload,
      updatedAt: new Date().toISOString(),
    }
    list[index] = updated
    this.setStorage(list)
    return updated
  }

  async excluir(id: string): Promise<boolean> {
    const list = this.getStorage()
    const filtered = list.filter((e) => e.id !== id)
    this.setStorage(filtered)
    return true
  }
}

export const equipamentoBandaService = new EquipamentoBandaService()
