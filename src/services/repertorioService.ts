import type {
  EventoRepertorio,
  Musica,
  NovaMusicaPayload,
  RepertorioBloco,
  RepertorioItem,
  RepertorioModelo,
  StatusMusica,
  TipoRepertorio,
  UsoMusica,
} from '../types/repertorio'
import { formatSegundosToMMSS, parseDuracaoToSegundos } from '../utils/repertorioAbcUtils'
import { apiRequest } from './apiClient'

const STORAGE_KEY = 'stageflow_repertorio_v3'
const GENERAL_PDF_KEY = 'stageflow_repertorio_pdf_geral_v1'
const GENERAL_PDF_MARKER = '__REPERTORIO_GERAL_PDF__'
const STAGE_SETLIST_KEY = 'stageflow_repertorio_palco_v1'
const STAGE_SETLIST_MARKER = '__REPERTORIO_PALCO_SETLIST__'

export interface RepertorioPdfGeral {
  id?: string
  nome: string
  dataUrl: string
  atualizadoEm: string
}

export interface StageSetlistData {
  folha1: string
  folha2: string
  atualizadoEm?: string
}

interface BackendMusica {
  id: string
  titulo: string
  artista: string
  tom?: string
  genero?: string
  duracao?: string
  duracaoSegundos?: number
  tipos?: string
  statusPreparo?: string
  linkCifra?: string
  linkAudio?: string
  linkYoutube?: string
  observacoes?: string
  documentoNome?: string
  documentoTipo?: string
  documentoConteudoTexto?: string
  documentoUrl?: string
  ativa?: boolean
  createdAt?: string
}

function parseTipos(raw?: string): TipoRepertorio[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is TipoRepertorio => s === 'A' || s === 'B' || s === 'C')
}

function fromBackend(b: BackendMusica): Musica {
  const seg = b.duracaoSegundos ?? parseDuracaoToSegundos(b.duracao)
  const statusRaw = (b.statusPreparo || 'PRONTA').toUpperCase()
  const statusPreparo: StatusMusica =
    statusRaw === 'ENSAIANDO' || statusRaw === 'SUGESTAO' ? statusRaw : 'PRONTA'

  return {
    id: b.id,
    titulo: b.titulo,
    artista: b.artista,
    tom: b.tom || '',
    genero: b.genero || '',
    duracao: b.duracao || (seg > 0 ? formatSegundosToMMSS(seg) : ''),
    duracaoSegundos: seg,
    tipos: parseTipos(b.tipos),
    statusPreparo,
    linkCifra: b.linkCifra || undefined,
    linkAudio: b.linkAudio || undefined,
    linkYoutube: b.linkYoutube || undefined,
    observacoes: b.observacoes || undefined,
    documento: b.documentoNome
      ? {
          nome: b.documentoNome,
          tipo: (b.documentoTipo as 'pdf' | 'docx' | 'txt') || 'pdf',
          url: b.documentoUrl || undefined,
          conteudoTexto: b.documentoConteudoTexto || undefined,
          dataUpload: b.createdAt || new Date().toISOString(),
        }
      : undefined,
    ativa: b.ativa !== false,
    createdAt: b.createdAt || new Date().toISOString(),
  }
}

function toBackend(p: Partial<NovaMusicaPayload>) {
  const seg = p.duracaoSegundos ?? parseDuracaoToSegundos(p.duracao)
  return {
    titulo: p.titulo,
    artista: p.artista || '',
    tom: p.tom || '',
    genero: p.genero || '',
    duracao: p.duracao || (seg > 0 ? formatSegundosToMMSS(seg) : null),
    duracaoSegundos: seg,
    tipos: (p.tipos || []).join(','),
    statusPreparo: p.statusPreparo || 'PRONTA',
    linkCifra: p.linkCifra || null,
    linkAudio: p.linkAudio || null,
    linkYoutube: p.linkYoutube || null,
    observacoes: p.observacoes || null,
    documentoNome: p.documento?.nome || null,
    documentoTipo: p.documento?.tipo || null,
    documentoConteudoTexto: p.documento?.conteudoTexto || null,
    documentoUrl: p.documento?.url || null,
    ativa: p.ativa !== false,
  }
}

class RepertorioService {
  private getStorage(): Musica[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) return JSON.parse(data)
    } catch (e) {
      console.error('Erro ao ler repertório do cache:', e)
    }
    return []
  }

  private setStorage(musicas: Musica[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(musicas))
    } catch (e) {
      console.error('Erro ao salvar repertório no cache:', e)
    }
  }

  getGeneralPdf(): RepertorioPdfGeral | null {
    try {
      const raw = localStorage.getItem(GENERAL_PDF_KEY)
      return raw ? (JSON.parse(raw) as RepertorioPdfGeral) : null
    } catch {
      return null
    }
  }

  async saveGeneralPdf(pdf: RepertorioPdfGeral): Promise<void> {
    localStorage.setItem(GENERAL_PDF_KEY, JSON.stringify(pdf))
    try {
      const all = await apiRequest<BackendMusica[]>('/repertorio')
      const existing = all.find((m) => m.titulo === GENERAL_PDF_MARKER)
      const payload = {
        titulo: GENERAL_PDF_MARKER,
        artista: 'STAGEFLOW_SYSTEM',
        tom: '-',
        genero: 'PDF',
        documentoNome: pdf.nome,
        documentoTipo: 'pdf',
        documentoUrl: pdf.dataUrl,
        ativa: false,
      }
      if (existing) {
        await apiRequest(`/repertorio/${existing.id}`, { method: 'PUT', data: payload })
      } else {
        await apiRequest('/repertorio', { method: 'POST', data: payload })
      }
    } catch (e) {
      console.warn('Falha ao sincronizar PDF geral com servidor:', e)
    }
  }

  async removeGeneralPdf(): Promise<void> {
    localStorage.removeItem(GENERAL_PDF_KEY)
    try {
      const all = await apiRequest<BackendMusica[]>('/repertorio')
      const existing = all.find((m) => m.titulo === GENERAL_PDF_MARKER)
      if (existing) {
        await apiRequest(`/repertorio/${existing.id}`, { method: 'DELETE' })
      }
    } catch (e) {
      console.warn('Falha ao remover PDF geral do servidor:', e)
    }
  }

  getStageSetlist(): StageSetlistData {
    try {
      const raw = localStorage.getItem(STAGE_SETLIST_KEY)
      if (raw) return JSON.parse(raw) as StageSetlistData
    } catch {
      // ignore
    }
    return { folha1: '', folha2: '' }
  }

  async saveStageSetlist(data: { folha1: string; folha2: string }): Promise<StageSetlistData> {
    const saved: StageSetlistData = {
      folha1: data.folha1,
      folha2: data.folha2,
      atualizadoEm: new Date().toISOString(),
    }
    localStorage.setItem(STAGE_SETLIST_KEY, JSON.stringify(saved))
    try {
      const all = await apiRequest<BackendMusica[]>('/repertorio')
      const existing = all.find((m) => m.titulo === STAGE_SETLIST_MARKER)
      const payload = {
        titulo: STAGE_SETLIST_MARKER,
        artista: 'STAGEFLOW_SYSTEM',
        tom: '-',
        genero: 'SETLIST',
        documentoNome: 'Setlist de Palco',
        documentoTipo: 'txt',
        documentoConteudoTexto: JSON.stringify(saved),
        ativa: false,
      }
      if (existing) {
        await apiRequest(`/repertorio/${existing.id}`, { method: 'PUT', data: payload })
      } else {
        await apiRequest('/repertorio', { method: 'POST', data: payload })
      }
    } catch (e) {
      console.warn('Falha ao sincronizar Setlist de Palco com servidor:', e)
    }
    return saved
  }

  async listarTodas(): Promise<Musica[]> {
    try {
      const data = await apiRequest<BackendMusica[]>('/repertorio')
      const pdfMarker = data.find((m) => m.titulo === GENERAL_PDF_MARKER)
      if (pdfMarker && pdfMarker.documentoNome && pdfMarker.documentoUrl) {
        localStorage.setItem(
          GENERAL_PDF_KEY,
          JSON.stringify({
            id: pdfMarker.id,
            nome: pdfMarker.documentoNome,
            dataUrl: pdfMarker.documentoUrl,
            atualizadoEm: pdfMarker.createdAt || new Date().toISOString(),
          })
        )
      } else {
        localStorage.removeItem(GENERAL_PDF_KEY)
      }

      const stageMarker = data.find((m) => m.titulo === STAGE_SETLIST_MARKER)
      if (stageMarker && stageMarker.documentoConteudoTexto) {
        localStorage.setItem(STAGE_SETLIST_KEY, stageMarker.documentoConteudoTexto)
      }

      const songs = data
        .filter((m) => m.titulo !== GENERAL_PDF_MARKER && m.titulo !== STAGE_SETLIST_MARKER)
        .map(fromBackend)
      this.setStorage(songs)
      return songs
    } catch (e) {
      console.warn('Falha ao buscar repertório do servidor, usando cache local:', e)
      return this.getStorage()
    }
  }

  async buscarPorId(id: string): Promise<Musica | null> {
    const list = await this.listarTodas()
    return list.find((m) => m.id === id) || null
  }

  async criar(payload: NovaMusicaPayload): Promise<Musica> {
    const created = await apiRequest<BackendMusica>('/repertorio', {
      method: 'POST',
      data: toBackend(payload),
    })
    const mapped = fromBackend(created)
    const list = this.getStorage()
    this.setStorage([mapped, ...list])
    return mapped
  }

  async atualizar(id: string, payload: Partial<NovaMusicaPayload>): Promise<Musica | null> {
    const list = this.getStorage()
    const existing = list.find((m) => m.id === id)
    const merged = existing ? { ...existing, ...payload } : payload

    const updated = await apiRequest<BackendMusica>(`/repertorio/${id}`, {
      method: 'PUT',
      data: toBackend(merged),
    })
    const mapped = fromBackend(updated)
    this.setStorage(list.map((m) => (m.id === id ? mapped : m)))
    return mapped
  }

  async excluir(id: string): Promise<boolean> {
    await apiRequest(`/repertorio/${id}`, { method: 'DELETE' })
    const list = this.getStorage()
    this.setStorage(list.filter((m) => m.id !== id))
    return true
  }

  async verificarUso(id: string): Promise<UsoMusica> {
    try {
      return await apiRequest<UsoMusica>(`/repertorio/${id}/uso`)
    } catch {
      return { modelos: [], eventos: [] }
    }
  }

  async obterModelo(tipo: TipoRepertorio): Promise<RepertorioModelo> {
    const res = await apiRequest<RepertorioModelo & { itens: Array<RepertorioItem & { tipos?: string | TipoRepertorio[] }> }>(
      `/repertorios-modelo/${tipo}`
    )
    return {
      ...res,
      itens: (res.itens || []).map((it) => ({
        ...it,
        tipos: Array.isArray(it.tipos) ? it.tipos : parseTipos(it.tipos),
      })),
    }
  }

  async salvarModelo(
    tipo: TipoRepertorio,
    blocos: RepertorioBloco[],
    itens: RepertorioItem[]
  ): Promise<RepertorioModelo> {
    const res = await apiRequest<RepertorioModelo & { itens: Array<RepertorioItem & { tipos?: string | TipoRepertorio[] }> }>(
      `/repertorios-modelo/${tipo}`,
      {
        method: 'PUT',
        data: {
          tipoRepertorio: tipo,
          blocos: blocos.map((b, idx) => ({ tempId: b.id, nome: b.nome, ordem: idx })),
          itens: itens.map((it, idx) => ({
            blocoRef: it.blocoId,
            musicaId: it.musicaId,
            ordem: idx,
            isReserva: Boolean(it.isReserva),
            isPedidoCliente: false,
          })),
        },
      }
    )
    return {
      ...res,
      itens: (res.itens || []).map((it) => ({
        ...it,
        tipos: Array.isArray(it.tipos) ? it.tipos : parseTipos(it.tipos),
      })),
    }
  }

  async obterRepertorioEvento(eventoId: string): Promise<EventoRepertorio> {
    const res = await apiRequest<EventoRepertorio & { itens: Array<RepertorioItem & { tipos?: string | TipoRepertorio[] }> }>(
      `/eventos/${eventoId}/repertorio`
    )
    return {
      ...res,
      itens: (res.itens || []).map((it) => ({
        ...it,
        tipos: Array.isArray(it.tipos) ? it.tipos : parseTipos(it.tipos),
      })),
    }
  }

  async copiarModeloParaEvento(eventoId: string, tipo: TipoRepertorio): Promise<EventoRepertorio> {
    const res = await apiRequest<EventoRepertorio & { itens: Array<RepertorioItem & { tipos?: string | TipoRepertorio[] }> }>(
      `/eventos/${eventoId}/repertorio/copiar-modelo/${tipo}`,
      { method: 'POST' }
    )
    return {
      ...res,
      itens: (res.itens || []).map((it) => ({
        ...it,
        tipos: Array.isArray(it.tipos) ? it.tipos : parseTipos(it.tipos),
      })),
    }
  }

  async salvarRepertorioEvento(
    eventoId: string,
    tipoRepertorio: TipoRepertorio | null | undefined,
    blocos: RepertorioBloco[],
    itens: RepertorioItem[]
  ): Promise<EventoRepertorio> {
    const res = await apiRequest<EventoRepertorio & { itens: Array<RepertorioItem & { tipos?: string | TipoRepertorio[] }> }>(
      `/eventos/${eventoId}/repertorio`,
      {
        method: 'PUT',
        data: {
          tipoRepertorio: tipoRepertorio || null,
          blocos: blocos.map((b, idx) => ({ tempId: b.id, nome: b.nome, ordem: idx })),
          itens: itens.map((it, idx) => ({
            blocoRef: it.blocoId,
            musicaId: it.musicaId,
            ordem: idx,
            isReserva: Boolean(it.isReserva),
            isPedidoCliente: Boolean(it.isPedidoCliente),
          })),
        },
      }
    )
    return {
      ...res,
      itens: (res.itens || []).map((it) => ({
        ...it,
        tipos: Array.isArray(it.tipos) ? it.tipos : parseTipos(it.tipos),
      })),
    }
  }
}

export const repertorioService = new RepertorioService()
