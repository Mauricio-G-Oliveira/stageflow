import type { Evento, NovoEventoPayload } from '../types/evento'

const STORAGE_KEY = 'stageflow_eventos_v3'

export interface RelatorioFechador {
  fechadorNome: string
  quantidadeShows: number
  totalCacheBruto: number
  totalComissao: number
  shows: Array<{
    id: string
    titulo: string
    data: string
    localNome: string
    cidade: string
    cacheTotal: number
    comissaoValor?: number
  }>
}

class EventoService {
  private getStorage(): Evento[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) {
        return JSON.parse(data)
      }
    } catch (e) {
      console.error('Erro ao ler eventos do localStorage:', e)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    return []
  }

  private setStorage(eventos: Evento[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(eventos))
    } catch (e) {
      console.error('Erro ao salvar eventos no localStorage:', e)
    }
  }

  async listarTodos(): Promise<Evento[]> {
    return this.getStorage()
  }

  async buscarPorId(id: string): Promise<Evento | null> {
    const list = this.getStorage()
    return list.find((e) => e.id === id) || null
  }

  async criar(payload: NovoEventoPayload): Promise<Evento> {
    const list = this.getStorage()
    const now = new Date().toISOString()
    const novo: Evento = {
      ...payload,
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    }
    const updated = [novo, ...list]
    this.setStorage(updated)
    return novo
  }

  async atualizar(id: string, payload: Partial<NovoEventoPayload>): Promise<Evento | null> {
    const list = this.getStorage()
    const index = list.findIndex((e) => e.id === id)
    if (index === -1) return null

    const updatedEvento: Evento = {
      ...list[index],
      ...payload,
      updatedAt: new Date().toISOString(),
    }
    list[index] = updatedEvento
    this.setStorage(list)
    return updatedEvento
  }

  async excluir(id: string): Promise<boolean> {
    const list = this.getStorage()
    const filtered = list.filter((e) => e.id !== id)
    this.setStorage(filtered)
    return true
  }

  // Relatório de prestação de contas: Quem fechou cada show e valores gerados
  async obterRelatorioFechadores(): Promise<RelatorioFechador[]> {
    const eventos = this.getStorage()
    const mapa = new Map<string, RelatorioFechador>()

    eventos.forEach((evt) => {
      const nomeFechador = evt.fechadoPor?.nome?.trim() || 'Não Especificado'
      if (!mapa.has(nomeFechador)) {
        mapa.set(nomeFechador, {
          fechadorNome: nomeFechador,
          quantidadeShows: 0,
          totalCacheBruto: 0,
          totalComissao: 0,
          shows: [],
        })
      }

      const item = mapa.get(nomeFechador)!
      item.quantidadeShows += 1
      item.totalCacheBruto += evt.cacheTotal || 0
      item.totalComissao += evt.fechadoPor?.comissaoValor || 0
      item.shows.push({
        id: evt.id,
        titulo: evt.titulo,
        data: evt.data,
        localNome: evt.localNome,
        cidade: evt.cidade,
        cacheTotal: evt.cacheTotal,
        comissaoValor: evt.fechadoPor?.comissaoValor,
      })
    })

    return Array.from(mapa.values()).sort((a, b) => b.totalCacheBruto - a.totalCacheBruto)
  }
}

export const eventoService = new EventoService()
