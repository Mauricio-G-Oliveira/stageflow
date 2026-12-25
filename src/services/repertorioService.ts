import type { Musica, NovaMusicaPayload } from '../types/repertorio'

const STORAGE_KEY = 'stageflow_repertorio_v3'
const GENERAL_PDF_KEY = 'stageflow_repertorio_pdf_geral_v1'

export interface RepertorioPdfGeral {
  nome: string
  dataUrl: string
  atualizadoEm: string
}

class RepertorioService {
  private getStorage(): Musica[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) {
        return JSON.parse(data)
      }
    } catch (e) {
      console.error('Erro ao ler repertório do localStorage:', e)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    return []
  }

  getGeneralPdf(): RepertorioPdfGeral | null {
    try {
      const raw = localStorage.getItem(GENERAL_PDF_KEY)
      return raw ? (JSON.parse(raw) as RepertorioPdfGeral) : null
    } catch {
      return null
    }
  }

  saveGeneralPdf(pdf: RepertorioPdfGeral): void {
    localStorage.setItem(GENERAL_PDF_KEY, JSON.stringify(pdf))
  }

  removeGeneralPdf(): void {
    localStorage.removeItem(GENERAL_PDF_KEY)
  }

  private setStorage(musicas: Musica[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(musicas))
    } catch (e) {
      console.error('Erro ao salvar repertório no localStorage:', e)
    }
  }

  async listarTodas(): Promise<Musica[]> {
    return this.getStorage()
  }

  async buscarPorId(id: string): Promise<Musica | null> {
    const list = this.getStorage()
    return list.find((m) => m.id === id) || null
  }

  async criar(payload: NovaMusicaPayload): Promise<Musica> {
    const list = this.getStorage()
    const nova: Musica = {
      ...payload,
      id: `sng-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    }
    const updated = [nova, ...list]
    this.setStorage(updated)
    return nova
  }

  async atualizar(id: string, payload: Partial<NovaMusicaPayload>): Promise<Musica | null> {
    const list = this.getStorage()
    const index = list.findIndex((m) => m.id === id)
    if (index === -1) return null

    const updated: Musica = {
      ...list[index],
      ...payload,
    }
    list[index] = updated
    this.setStorage(list)
    return updated
  }

  async excluir(id: string): Promise<boolean> {
    const list = this.getStorage()
    const filtered = list.filter((m) => m.id !== id)
    this.setStorage(filtered)
    return true
  }
}

export const repertorioService = new RepertorioService()
