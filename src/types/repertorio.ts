export type TipoRepertorio = 'A' | 'B' | 'C'
export type StatusMusica = 'PRONTA' | 'ENSAIANDO' | 'SUGESTAO'

export interface DocumentoAnexo {
  nome: string
  tipo: 'pdf' | 'docx' | 'txt'
  url?: string
  conteudoTexto?: string
  dataUpload: string
}

export interface Musica {
  id: string
  titulo: string
  artista: string
  tom: string
  genero: string
  duracao?: string
  duracaoSegundos: number
  tipos: TipoRepertorio[]
  statusPreparo: StatusMusica
  linkCifra?: string
  linkAudio?: string
  linkYoutube?: string
  observacoes?: string
  documento?: DocumentoAnexo
  ativa: boolean
  createdAt: string
}

export type NovaMusicaPayload = Omit<Musica, 'id' | 'createdAt'>

export interface RepertorioBloco {
  id: string
  nome: string
  ordem: number
}

export interface RepertorioItem {
  id: string
  blocoId: string | null
  musicaId: string
  ordem: number
  isReserva: boolean
  isPedidoCliente: boolean
  titulo: string
  artista: string
  tom: string
  duracao: string
  duracaoSegundos: number
  linkYoutube?: string | null
  statusPreparo: StatusMusica
  tipos: TipoRepertorio[]
}

export interface RepertorioModelo {
  id: string
  tipo: TipoRepertorio
  nome: string
  descricao?: string | null
  blocos: RepertorioBloco[]
  itens: RepertorioItem[]
  duracaoTotalSegundos: number
}

export interface EventoRepertorio {
  eventoId: string
  eventoTitulo: string
  eventoData: string
  tipoRepertorio?: TipoRepertorio | null
  tempoShowMinutos: number
  blocos: RepertorioBloco[]
  itens: RepertorioItem[]
  duracaoTotalSegundos: number
}

export interface UsoMusica {
  modelos: string[]
  eventos: string[]
}
