import type {
  Musica,
  RepertorioBloco,
  RepertorioItem,
  RepertorioModelo,
  StatusMusica,
  TipoRepertorio,
} from '../types/repertorio'

export const TIPO_REPERTORIO_LABEL: Record<TipoRepertorio, string> = {
  A: 'Tipo A — Pubs de Rock',
  B: 'Tipo B — Festas Anos 80 / Flashback',
  C: 'Tipo C — Casamentos e Festas Fechadas',
}

export const STATUS_MUSICA_LABEL: Record<StatusMusica, string> = {
  PRONTA: 'Pronta',
  ENSAIANDO: 'Ensaiando',
  SUGESTAO: 'Sugestão',
}

export function parseDuracaoToSegundos(duracao?: string): number {
  if (!duracao) return 0
  const clean = duracao.trim()
  if (!clean) return 0
  if (clean.includes(':')) {
    const parts = clean.split(':')
    const min = parseInt(parts[0] || '0', 10)
    const sec = parseInt(parts[1] || '0', 10)
    if (Number.isNaN(min) || Number.isNaN(sec)) return 0
    return Math.max(0, min * 60 + Math.min(59, Math.max(0, sec)))
  }
  const onlyMin = parseInt(clean, 10)
  return Number.isNaN(onlyMin) ? 0 : Math.max(0, onlyMin * 60)
}

export function formatSegundosToMMSS(segundos: number): string {
  const safe = Math.max(0, Math.round(segundos))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatSegundosExtenso(segundos: number): string {
  const safe = Math.max(0, Math.round(segundos))
  const totalMin = Math.round(safe / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h <= 0) return `${m}min`
  return m > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${h}h`
}

export function calcularDuracaoPrincipalSegundos(itens: Array<{ duracaoSegundos: number; isReserva?: boolean }>): number {
  return itens.filter((i) => !i.isReserva).reduce((acc, i) => acc + (i.duracaoSegundos || 0), 0)
}

export function compararTempoShow(duracaoSegundos: number, tempoShowMinutos: number): {
  status: 'abaixo' | 'acima' | 'ideal'
  diferencaMinutos: number
  mensagem: string
} {
  const showSegundos = Math.max(0, tempoShowMinutos) * 60
  const diffMin = Math.round((duracaoSegundos - showSegundos) / 60)
  if (diffMin < -10) {
    return {
      status: 'abaixo',
      diferencaMinutos: Math.abs(diffMin),
      mensagem: `Repertório ${Math.abs(diffMin)} min abaixo do tempo do show (${formatSegundosExtenso(showSegundos)}).`,
    }
  }
  if (diffMin > 15) {
    return {
      status: 'acima',
      diferencaMinutos: diffMin,
      mensagem: `Repertório ${diffMin} min acima do tempo do show (${formatSegundosExtenso(showSegundos)}).`,
    }
  }
  return {
    status: 'ideal',
    diferencaMinutos: Math.abs(diffMin),
    mensagem: `Duração alinhada com o tempo do show (${formatSegundosExtenso(showSegundos)}).`,
  }
}

export function hasDuplicateMusica(itens: Array<{ musicaId: string }>, musicaId: string): boolean {
  return itens.some((i) => i.musicaId === musicaId)
}

export function filtrarBiblioteca(
  musicas: Musica[],
  filtros: {
    busca?: string
    tipo?: 'TODOS' | TipoRepertorio | 'SEM_ETIQUETA'
    status?: 'TODOS' | StatusMusica
  }
): Musica[] {
  const q = (filtros.busca || '').trim().toLowerCase()
  return musicas.filter((m) => {
    const matchBusca =
      !q || m.titulo.toLowerCase().includes(q) || (m.artista || '').toLowerCase().includes(q)
    const matchTipo =
      !filtros.tipo ||
      filtros.tipo === 'TODOS' ||
      (filtros.tipo === 'SEM_ETIQUETA'
        ? !m.tipos || m.tipos.length === 0
        : (m.tipos || []).includes(filtros.tipo))
    const matchStatus =
      !filtros.status || filtros.status === 'TODOS' || m.statusPreparo === filtros.status
    return matchBusca && matchTipo && matchStatus
  })
}

export function ordenarBibliotecaParaModelo(musicas: Musica[], tipoModelo: TipoRepertorio): Musica[] {
  return [...musicas].sort((a, b) => {
    const aHas = (a.tipos || []).includes(tipoModelo) ? 0 : 1
    const bHas = (b.tipos || []).includes(tipoModelo) ? 0 : 1
    if (aHas !== bHas) return aHas - bHas
    return a.titulo.localeCompare(b.titulo, 'pt-BR')
  })
}

export function copiarModeloParaListaIndependente(modelo: RepertorioModelo): {
  blocos: RepertorioBloco[]
  itens: RepertorioItem[]
} {
  const blocoMap = new Map<string, string>()
  const blocos: RepertorioBloco[] = modelo.blocos.map((b, idx) => {
    const newId = `evt-blk-${idx}-${b.id}`
    blocoMap.set(b.id, newId)
    return { ...b, id: newId }
  })
  const itens: RepertorioItem[] = modelo.itens.map((it, idx) => ({
    ...it,
    id: `evt-itm-${idx}-${it.id}`,
    blocoId: it.blocoId ? blocoMap.get(it.blocoId) || null : null,
    isPedidoCliente: false,
  }))
  return { blocos, itens }
}
