import type { Musico, NovoMusicoPayload } from '../types/musico'

const STORAGE_KEY = 'stageflow_equipe_banda_v4'

class MusicoService {
  private getStorage(): Musico[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) {
        return JSON.parse(data)
      }
    } catch (e) {
      console.error('Erro ao ler equipe do localStorage:', e)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    return []
  }

  private setStorage(equipe: Musico[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(equipe))
    } catch (e) {
      console.error('Erro ao salvar equipe no localStorage:', e)
    }
  }

  async listarTodos(): Promise<Musico[]> {
    return this.getStorage()
  }

  async buscarPorId(id: string): Promise<Musico | null> {
    const list = this.getStorage()
    return list.find((m) => m.id === id) || null
  }

  async criar(payload: NovoMusicoPayload): Promise<Musico> {
    const list = this.getStorage()
    const now = new Date().toISOString()
    const novo: Musico = {
      ...payload,
      id: `eq-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    }
    const updated = [...list, novo]
    this.setStorage(updated)
    return novo
  }

  async atualizar(id: string, payload: Partial<NovoMusicoPayload>): Promise<Musico | null> {
    const list = this.getStorage()
    const index = list.findIndex((m) => m.id === id)
    if (index === -1) return null

    const updatedMusico: Musico = {
      ...list[index],
      ...payload,
      updatedAt: new Date().toISOString(),
    }
    list[index] = updatedMusico
    this.setStorage(list)
    return updatedMusico
  }

  async excluir(id: string): Promise<boolean> {
    const list = this.getStorage()
    const filtered = list.filter((m) => m.id !== id)
    this.setStorage(filtered)
    return true
  }
}

export const musicoService = new MusicoService()
