import type { Evento, NovoEventoPayload, StatusEvento, TipoEvento } from '../types/evento'
import { apiRequest } from './apiClient'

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

interface BackendEvento {
  id: string
  titulo: string
  tipoEvento?: string
  dataEvento: string
  status: string
  horarioMontagem?: string
  horarioPassagemSom?: string
  horarioInicioShow?: string
  tempoShowMinutos?: number
  numeroSets?: number
  intervaloMinutos?: number
  localNome?: string
  endereco?: string
  cidade?: string
  estado?: string
  contratanteNome?: string
  contratanteTelefone?: string
  contratanteDocumento?: string
  fechadoPorNome?: string
  comissaoValor?: number
  cacheTotal?: number
  cachePorMusico?: number
  valorSinal?: number
  formaPagamento?: string
  chavePixPagamento?: string
  observacoes?: string
  linkMapa?: string
  temConsumacao?: boolean
  repertorioPdfNome?: string
  repertorioPdfUrl?: string
  tipoRepertorio?: string
  createdAt?: string
}

function fromBackend(b: BackendEvento): Evento {
  const statusLower = (b.status || 'confirmado').toLowerCase() as StatusEvento
  const cacheTotal = Number(b.cacheTotal || 0)
  const comissaoValor = b.comissaoValor !== undefined && b.comissaoValor !== null
    ? Number(b.comissaoValor)
    : Number((cacheTotal * 0.1).toFixed(2))
  const tipoRep = b.tipoRepertorio === 'A' || b.tipoRepertorio === 'B' || b.tipoRepertorio === 'C'
    ? b.tipoRepertorio
    : undefined

  return {
    id: b.id,
    titulo: b.titulo,
    tipoEvento: (b.tipoEvento || 'geral') as TipoEvento,
    tipoRepertorio: tipoRep,
    data: b.dataEvento,
    status: statusLower,
    horarioMontagem: b.horarioMontagem || '18:00',
    horarioPassagemSom: b.horarioPassagemSom || '19:30',
    horarioInicioShow: b.horarioInicioShow || '21:00',
    tempoShowMinutos: b.tempoShowMinutos ?? 180,
    numeroSets: b.numeroSets ?? 2,
    intervaloMinutos: b.intervaloMinutos ?? 20,
    localNome: b.localNome || '',
    endereco: b.endereco || '',
    cidade: b.cidade || '',
    estado: b.estado || '',
    linkMapa: b.linkMapa || undefined,
    temConsumacao: Boolean(b.temConsumacao),
    contratanteNome: b.contratanteNome || '',
    contratanteTelefone: b.contratanteTelefone || '',
    contratanteDocumento: b.contratanteDocumento || undefined,
    fechadoPor: {
      nome: b.fechadoPorNome || '',
      comissaoPorcentagem: 10,
      comissaoValor,
    },
    cacheTotal,
    cachePorMusico: Number(b.cachePorMusico || 0),
    valorSinal: Number(b.valorSinal || 0),
    formaPagamento: (b.formaPagamento || 'pix') as Evento['formaPagamento'],
    chavePixPagamento: b.chavePixPagamento || undefined,
    musicosEscalados: [],
    repertorioPdfNome: b.repertorioPdfNome || undefined,
    repertorioPdfUrl: b.repertorioPdfUrl || undefined,
    observacoes: b.observacoes || undefined,
    createdAt: b.createdAt || new Date().toISOString(),
    updatedAt: b.createdAt || new Date().toISOString(),
  }
}

function toBackend(p: Partial<NovoEventoPayload>) {
  return {
    titulo: p.titulo,
    tipoEvento: p.tipoEvento || 'geral',
    tipoRepertorio: p.tipoRepertorio || null,
    dataEvento: p.data,
    status: (p.status || 'confirmado').toUpperCase(),
    horarioMontagem: p.horarioMontagem || '18:00',
    horarioPassagemSom: p.horarioPassagemSom || '19:30',
    horarioInicioShow: p.horarioInicioShow || '21:00',
    tempoShowMinutos: p.tempoShowMinutos ?? 180,
    numeroSets: p.numeroSets ?? 2,
    intervaloMinutos: p.intervaloMinutos ?? 20,
    localNome: p.localNome || '',
    endereco: p.endereco || '',
    cidade: p.cidade || '',
    estado: p.estado || '',
    contratanteNome: p.contratanteNome || '',
    contratanteTelefone: p.contratanteTelefone || '',
    contratanteDocumento: p.contratanteDocumento || null,
    fechadoPorNome: p.fechadoPor?.nome || '',
    comissaoValor: p.fechadoPor?.comissaoValor ?? Number(((p.cacheTotal || 0) * 0.1).toFixed(2)),
    cacheTotal: p.cacheTotal ?? 0,
    cachePorMusico: p.cachePorMusico ?? 0,
    valorSinal: p.valorSinal ?? 0,
    formaPagamento: p.formaPagamento || 'pix',
    chavePixPagamento: p.chavePixPagamento || null,
    observacoes: p.observacoes || null,
    linkMapa: p.linkMapa || null,
    temConsumacao: Boolean(p.temConsumacao),
    repertorioPdfNome: p.repertorioPdfNome || null,
    repertorioPdfUrl: p.repertorioPdfUrl || null,
  }
}

class EventoService {
  private getStorage(): Evento[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) return JSON.parse(data)
    } catch (e) {
      console.error('Erro ao ler eventos do cache:', e)
    }
    return []
  }

  private setStorage(eventos: Evento[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(eventos))
    } catch (e) {
      console.error('Erro ao salvar eventos no cache:', e)
    }
  }

  async listarTodos(): Promise<Evento[]> {
    try {
      const data = await apiRequest<BackendEvento[]>('/eventos')
      const mapped = data.map(fromBackend)
      this.setStorage(mapped)
      return mapped
    } catch (e) {
      console.warn('Falha ao buscar eventos do servidor, usando cache local:', e)
      return this.getStorage()
    }
  }

  async buscarPorId(id: string): Promise<Evento | null> {
    const list = await this.listarTodos()
    return list.find((e) => e.id === id) || null
  }

  async criar(payload: NovoEventoPayload): Promise<Evento> {
    const created = await apiRequest<BackendEvento>('/eventos', {
      method: 'POST',
      data: toBackend(payload),
    })
    const mapped = fromBackend(created)
    const list = this.getStorage()
    this.setStorage([mapped, ...list])
    return mapped
  }

  async atualizar(id: string, payload: Partial<NovoEventoPayload>): Promise<Evento | null> {
    const list = this.getStorage()
    const existing = list.find((e) => e.id === id)
    const merged = existing ? { ...existing, ...payload } : payload

    const updated = await apiRequest<BackendEvento>(`/eventos/${id}`, {
      method: 'PUT',
      data: toBackend(merged),
    })
    const mapped = fromBackend(updated)
    this.setStorage(list.map((e) => (e.id === id ? mapped : e)))
    return mapped
  }

  async excluir(id: string): Promise<boolean> {
    await apiRequest(`/eventos/${id}`, { method: 'DELETE' })
    const list = this.getStorage()
    this.setStorage(list.filter((e) => e.id !== id))
    return true
  }

  async obterRelatorioFechadores(): Promise<RelatorioFechador[]> {
    const eventos = await this.listarTodos()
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
