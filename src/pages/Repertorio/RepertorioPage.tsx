import { useState, useEffect, type FormEvent, type ChangeEvent, useRef } from 'react'
import {
  Music2,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  CheckCircle2,
  X,
  FileMusic,
  Upload,
  FileText,
  Eye,
  FileCheck,
  Play,
  Maximize2,
  Monitor,
  Pencil,
  Save,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import type {
  Musica,
  NovaMusicaPayload,
  DocumentoAnexo,
  TipoRepertorio,
  StatusMusica,
  RepertorioModelo,
  RepertorioBloco,
  RepertorioItem,
} from '../../types/repertorio'
import {
  repertorioService,
  type RepertorioPdfGeral,
  type StageSetlistData,
} from '../../services/repertorioService'
import {
  STATUS_MUSICA_LABEL,
  TIPO_REPERTORIO_LABEL,
  filtrarBiblioteca,
  formatSegundosToMMSS,
  parseDuracaoToSegundos,
} from '../../utils/repertorioAbcUtils'
import { SetlistEditor } from '../../components/Repertorio/SetlistEditor'
import { parseDocxToText } from '../../utils/documentParser'
import { VisualizadorDocumento } from './VisualizadorDocumento'
import { Button } from '../../components/Button/Button'
import { Input } from '../../components/Input/Input'

export function RepertorioPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [activeLayer, setActiveLayer] = useState<'BIBLIOTECA' | TipoRepertorio>('BIBLIOTECA')
  const [musicas, setMusicas] = useState<Musica[]>([])
  const [generalPdf, setGeneralPdf] = useState<RepertorioPdfGeral | null>(null)
  const [stageSetlist, setStageSetlist] = useState<StageSetlistData>({ folha1: '', folha2: '' })
  const [stageModeOpen, setStageModeOpen] = useState(false)
  const [stageSheet, setStageSheet] = useState<'1' | '2' | 'both'>('1')
  const [stageFontSize, setStageFontSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [isEditingStageSetlist, setIsEditingStageSetlist] = useState(false)
  const [folha1Draft, setFolha1Draft] = useState('')
  const [folha2Draft, setFolha2Draft] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterTipo, setFilterTipo] = useState<'TODOS' | TipoRepertorio | 'SEM_ETIQUETA'>('TODOS')
  const [filterStatus, setFilterStatus] = useState<'TODOS' | StatusMusica>('TODOS')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingMusicaId, setEditingMusicaId] = useState<string | null>(null)
  const [notification, setNotification] = useState<string | null>(null)

  // Modelo A / B / C State
  const [modeloAtual, setModeloAtual] = useState<RepertorioModelo | null>(null)
  const [modeloBlocos, setModeloBlocos] = useState<RepertorioBloco[]>([])
  const [modeloItens, setModeloItens] = useState<RepertorioItem[]>([])
  const [loadingModelo, setLoadingModelo] = useState(false)
  const [savingModelo, setSavingModelo] = useState(false)

  // Document Viewer State
  const [viewingDoc, setViewingDoc] = useState<{
    titulo: string
    artista: string
    tipo: 'pdf' | 'docx' | 'txt'
    pdfUrl?: string
    textoConteudo?: string
  } | null>(null)

  // Direct File Reader Trigger
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form State
  const [titulo, setTitulo] = useState('')
  const [artista, setArtista] = useState('')
  const [tom, setTom] = useState('C')
  const [genero, setGenero] = useState('')
  const [duracao, setDuracao] = useState('03:30')
  const [tiposForm, setTiposForm] = useState<TipoRepertorio[]>(['A'])
  const [statusPreparo, setStatusPreparo] = useState<StatusMusica>('PRONTA')
  const [linkCifra, setLinkCifra] = useState('')
  const [linkYoutube, setLinkYoutube] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [documentoAnexo, setDocumentoAnexo] = useState<DocumentoAnexo | null>(null)

  const loadData = async () => {
    const list = await repertorioService.listarTodas()
    setMusicas(list)
    setGeneralPdf(repertorioService.getGeneralPdf())
    setStageSetlist(repertorioService.getStageSetlist())
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (!stageModeOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStageModeOpen(false)
      if (e.key === '1' || e.key === 'ArrowLeft') setStageSheet('1')
      if (e.key === '2' || e.key === 'ArrowRight') setStageSheet('2')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stageModeOpen])

  const handleOpenEditStageSetlist = () => {
    setFolha1Draft(stageSetlist.folha1)
    setFolha2Draft(stageSetlist.folha2)
    setIsEditingStageSetlist(true)
  }

  const handleSaveStageSetlist = async (e: FormEvent) => {
    e.preventDefault()
    const saved = await repertorioService.saveStageSetlist({
      folha1: folha1Draft,
      folha2: folha2Draft,
    })
    setStageSetlist(saved)
    setIsEditingStageSetlist(false)
    setNotification('Setlist de Palco (Folha 1 e Folha 2) salvo!')
    setTimeout(() => setNotification(null), 3500)
  }

  const parseBlocks = (raw: string) => {
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean)
    const blocks: Array<{ title: string; songs: string[] }> = []
    let current: { title: string; songs: string[] } | null = null

    for (const line of lines) {
      if (/^bloco\b/i.test(line)) {
        current = { title: line, songs: [] }
        blocks.push(current)
      } else {
        if (!current) {
          current = { title: 'REPERTÓRIO', songs: [] }
          blocks.push(current)
        }
        current.songs.push(line)
      }
    }
    return blocks
  }

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

  const handleGeneralPdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 3 * 1024 * 1024) {
      alert('O PDF deve ter no máximo 3 MB para salvar gratuitamente no sistema.')
      return
    }
    const dataUrl = await readFileAsDataUrl(file)
    const novoPdf: RepertorioPdfGeral = {
      nome: file.name,
      dataUrl,
      atualizadoEm: new Date().toISOString(),
    }
    await repertorioService.saveGeneralPdf(novoPdf)
    setGeneralPdf(novoPdf)
    setNotification(`PDF geral do repertório atualizado: ${file.name}`)
    setTimeout(() => setNotification(null), 3500)
    e.target.value = ''
  }

  const handleRemoveGeneralPdf = async () => {
    if (!window.confirm('Remover o PDF geral do repertório?')) return
    await repertorioService.removeGeneralPdf()
    setGeneralPdf(null)
    setNotification('PDF geral removido.')
    setTimeout(() => setNotification(null), 3000)
  }

  // File processing (PDF, Word DOCX, TXT)
  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>, isDirectPreview = false) => {
    const file = e.target.files?.[0]
    if (!file) return

    const extension = file.name.split('.').pop()?.toLowerCase() || ''
    const isPdf = extension === 'pdf'
    const isDocx = extension === 'docx' || extension === 'doc'
    const isTxt = extension === 'txt' || extension === 'cifra'

    if (!isPdf && !isDocx && !isTxt) {
      alert('Formato não suportado. Por favor, envie um arquivo PDF, Word (.docx) ou Texto (.txt).')
      return
    }

    const tipo: 'pdf' | 'docx' | 'txt' = isPdf ? 'pdf' : isDocx ? 'docx' : 'txt'
    let pdfUrl: string | undefined = undefined
    let textoConteudo: string | undefined = undefined

    if (isPdf) {
      if (isDirectPreview) {
        pdfUrl = URL.createObjectURL(file)
      } else {
        if (file.size > 3 * 1024 * 1024) {
          alert('O PDF anexado deve ter no máximo 3 MB.')
          return
        }
        pdfUrl = await readFileAsDataUrl(file)
      }
    } else if (isDocx) {
      textoConteudo = await parseDocxToText(file)
    } else {
      textoConteudo = await file.text()
    }

    if (isDirectPreview) {
      setViewingDoc({
        titulo: file.name.replace(/\.[^/.]+$/, ''),
        artista: 'Importação Rápida',
        tipo,
        pdfUrl,
        textoConteudo,
      })
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setDocumentoAnexo({
      nome: file.name,
      tipo,
      url: pdfUrl,
      conteudoTexto: textoConteudo,
      dataUpload: new Date().toISOString(),
    })
  }

  const loadModelo = async (tipo: TipoRepertorio) => {
    setLoadingModelo(true)
    try {
      const mod = await repertorioService.obterModelo(tipo)
      setModeloAtual(mod)
      setModeloBlocos(mod.blocos.length > 0 ? mod.blocos : [{ id: `blk-${Date.now()}`, nome: 'Bloco 1', ordem: 0 }])
      setModeloItens(mod.itens)
    } finally {
      setLoadingModelo(false)
    }
  }

  useEffect(() => {
    if (activeLayer !== 'BIBLIOTECA') {
      loadModelo(activeLayer)
    }
  }, [activeLayer])

  const handleSaveModelo = async () => {
    if (activeLayer === 'BIBLIOTECA') return
    setSavingModelo(true)
    try {
      const saved = await repertorioService.salvarModelo(activeLayer, modeloBlocos, modeloItens)
      setModeloAtual(saved)
      setModeloBlocos(saved.blocos)
      setModeloItens(saved.itens)
      setNotification(`${TIPO_REPERTORIO_LABEL[activeLayer]} salvo!`)
      setTimeout(() => setNotification(null), 3000)
    } finally {
      setSavingModelo(false)
    }
  }

  const handleOpenNewModal = () => {
    setEditingMusicaId(null)
    setTitulo('')
    setArtista('')
    setTom('C')
    setGenero('')
    setDuracao('03:30')
    setTiposForm(['A'])
    setStatusPreparo('PRONTA')
    setLinkCifra('')
    setLinkYoutube('')
    setObservacoes('')
    setDocumentoAnexo(null)
    setIsModalOpen(true)
  }

  const handleEditMusica = (m: Musica) => {
    setEditingMusicaId(m.id)
    setTitulo(m.titulo)
    setArtista(m.artista)
    setTom(m.tom || 'C')
    setGenero(m.genero || '')
    setDuracao(m.duracao || formatSegundosToMMSS(m.duracaoSegundos))
    setTiposForm(m.tipos || [])
    setStatusPreparo(m.statusPreparo || 'PRONTA')
    setLinkCifra(m.linkCifra || '')
    setLinkYoutube(m.linkYoutube || '')
    setObservacoes(m.observacoes || '')
    setDocumentoAnexo(m.documento || null)
    setIsModalOpen(true)
  }

  const handleToggleTipoForm = (tipo: TipoRepertorio) => {
    setTiposForm((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    )
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()

    if (!titulo.trim() || !artista.trim()) {
      alert('Preencha o título da música e o nome do artista.')
      return
    }

    const seg = parseDuracaoToSegundos(duracao)
    const payload: NovaMusicaPayload = {
      titulo: titulo.trim(),
      artista: artista.trim(),
      tom: tom.trim(),
      genero: genero.trim(),
      duracao: duracao.trim() || formatSegundosToMMSS(seg),
      duracaoSegundos: seg,
      tipos: tiposForm,
      statusPreparo,
      linkCifra: linkCifra.trim() || undefined,
      linkYoutube: linkYoutube.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
      documento: documentoAnexo || undefined,
      ativa: true,
    }

    if (editingMusicaId) {
      await repertorioService.atualizar(editingMusicaId, payload)
      setNotification(`Música "${titulo}" atualizada!`)
    } else {
      await repertorioService.criar(payload)
      setNotification(`Música "${titulo}" adicionada à biblioteca!`)
    }
    await loadData()
    if (activeLayer !== 'BIBLIOTECA') {
      await loadModelo(activeLayer)
    }
    setIsModalOpen(false)
    setTimeout(() => setNotification(null), 3000)
  }

  const handleDelete = async (id: string, tit: string) => {
    const uso = await repertorioService.verificarUso(id)
    const emUso = uso.modelos.length > 0 || uso.eventos.length > 0
    const msg = emUso
      ? `Atenção: "${tit}" está sendo usada em:\n` +
        (uso.modelos.length ? `• Modelos: ${uso.modelos.join(', ')}\n` : '') +
        (uso.eventos.length ? `• Eventos: ${uso.eventos.join(', ')}\n` : '') +
        `\nAo excluir, ela também será removida dessas listas. Confirmar exclusão?`
      : `Excluir "${tit}" da biblioteca?`

    if (window.confirm(msg)) {
      await repertorioService.excluir(id)
      await loadData()
      if (activeLayer !== 'BIBLIOTECA') {
        await loadModelo(activeLayer)
      }
      setNotification(`Música "${tit}" removida.`)
      setTimeout(() => setNotification(null), 3000)
    }
  }

  const handleOpenSongDoc = (musica: Musica) => {
    if (musica.documento) {
      setViewingDoc({
        titulo: musica.titulo,
        artista: musica.artista,
        tipo: musica.documento.tipo,
        pdfUrl: musica.documento.url,
        textoConteudo: musica.documento.conteudoTexto,
      })
    } else {
      setViewingDoc({
        titulo: musica.titulo,
        artista: musica.artista,
        tipo: 'txt',
        textoConteudo: `[${musica.titulo} - ${musica.artista}]\nTom Original: ${musica.tom}\nDuração: ${musica.duracao || formatSegundosToMMSS(musica.duracaoSegundos)}\n\nObservações Técnicas:\n${musica.observacoes || 'Sem observações.'}`,
      })
    }
  }

  const countA = musicas.filter((m) => (m.tipos || []).includes('A')).length
  const countB = musicas.filter((m) => (m.tipos || []).includes('B')).length
  const countC = musicas.filter((m) => (m.tipos || []).includes('C')).length
  const countSemEtiqueta = musicas.filter((m) => !m.tipos || m.tipos.length === 0).length

  const filteredMusicas = filtrarBiblioteca(musicas, {
    busca: searchTerm,
    tipo: filterTipo,
    status: filterStatus,
  })

  return (
    <div className="space-y-6">
      {/* Hidden file input for fast doc preview */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFileSelected(e, true)}
        accept=".pdf,.docx,.doc,.txt"
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Music2 className="w-6 h-6 text-[#0e6f5c]" />
            Repertório, Partituras & Cifras
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Organize músicas da banda com leitor integrado de PDF e Word (.docx) com rolagem para palco.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Upload className="w-4 h-4 text-teal-400" />}
          >
            Leitor Rápido (PDF/Word)
          </Button>

          {isAdmin && (
            <Button variant="primary" onClick={handleOpenNewModal} leftIcon={<Plus className="w-4 h-4" />}>
              Nova Música
            </Button>
          )}
        </div>
      </div>

      {notification && (
        <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* PDF Geral do Repertório (Trocável a qualquer momento) */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">PDF Geral do Repertório da Banda</h3>
            {generalPdf ? (
              <p className="text-xs text-slate-400 mt-0.5">
                Arquivo atual: <strong className="text-teal-300">{generalPdf.nome}</strong> • Atualizado em{' '}
                {new Date(generalPdf.atualizadoEm).toLocaleDateString('pt-BR')}
              </p>
            ) : (
              <p className="text-xs text-slate-400 mt-0.5">
                Nenhum PDF geral anexado ainda. {isAdmin ? 'Envie o PDF atualizado para a banda.' : 'Aguardando envio do admin.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {generalPdf && (
            <a
              href={generalPdf.dataUrl}
              download={generalPdf.nome}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0e6f5c] hover:bg-[#128a73] text-white text-xs font-bold transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Abrir / Baixar PDF</span>
            </a>
          )}

          {isAdmin && (
            <>
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors">
                <Upload className="w-3.5 h-3.5 text-teal-400" />
                <span>{generalPdf ? 'Trocar PDF' : 'Enviar PDF'}</span>
                <input type="file" accept=".pdf" onChange={handleGeneralPdfUpload} className="hidden" />
              </label>

              {generalPdf && (
                <button
                  onClick={handleRemoveGeneralPdf}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Remover PDF Geral"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modo Palco (Folha 1 & Folha 2 para TV / Monitor / Tablet no palco) */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Modo Palco — Setlist por Blocos (Folha 1 &amp; Folha 2)</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ideal para espelhar em TV, monitor ou tablet no palco, com troca rápida entre Folha 1 e Folha 2 (ou as 2 lado a lado).
            </p>
            <p className="text-xs text-amber-300 font-medium mt-1">
              {stageSetlist.folha1.trim() || stageSetlist.folha2.trim()
                ? `Folha 1: ${parseBlocks(stageSetlist.folha1).length} bloco(s) • Folha 2: ${parseBlocks(stageSetlist.folha2).length} bloco(s)`
                : 'Nenhum bloco cadastrado ainda — cole as duas folhas para usar no palco.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(stageSetlist.folha1.trim() || stageSetlist.folha2.trim()) && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Maximize2 className="w-3.5 h-3.5" />}
              onClick={() => {
                setStageSheet(stageSetlist.folha1.trim() ? '1' : '2')
                setStageModeOpen(true)
              }}
            >
              Abrir Modo Palco (Tela Cheia)
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Pencil className="w-3.5 h-3.5" />}
              onClick={handleOpenEditStageSetlist}
            >
              {stageSetlist.folha1.trim() || stageSetlist.folha2.trim()
                ? 'Editar Folha 1 / 2'
                : 'Colar Folha 1 / 2'}
            </Button>
          )}
        </div>
      </div>

      {/* Playlist Interna do YouTube */}
      {musicas.some((m) => m.linkYoutube) && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Play className="w-4 h-4 text-red-400" />
              Playlist Interna do YouTube ({musicas.filter((m) => m.linkYoutube).length})
            </h3>
            <span className="text-[11px] text-slate-400">Referências de estudo e ensaio</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {musicas
              .filter((m) => m.linkYoutube)
              .map((m) => (
                <a
                  key={m.id}
                  href={m.linkYoutube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-red-500/40 flex items-center justify-between gap-2 transition-colors group"
                >
                  <div className="min-w-0">
                    <strong className="text-xs text-white block truncate group-hover:text-red-300">{m.titulo}</strong>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {m.artista} • Tom {m.tom}
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center shrink-0">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </div>
                </a>
              ))}
          </div>
        </div>
      )}

      {/* Abas das Camadas: Biblioteca Geral + Modelos A, B e C */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'BIBLIOTECA' as const, label: `Biblioteca Geral (${musicas.length})` },
          { id: 'A' as const, label: 'Modelo A • Pubs Rock' },
          { id: 'B' as const, label: 'Modelo B • Anos 80' },
          { id: 'C' as const, label: 'Modelo C • Casamentos' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveLayer(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeLayer === tab.id
                ? 'bg-[#0e6f5c] text-white shadow-md'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeLayer === 'BIBLIOTECA' ? (
        <>
          {/* Contadores clicáveis por tipo */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { id: 'TODOS' as const, label: 'Total na Biblioteca', count: musicas.length, accent: 'text-white' },
              { id: 'A' as const, label: 'Tipo A (Pubs Rock)', count: countA, accent: 'text-teal-300' },
              { id: 'B' as const, label: 'Tipo B (Anos 80)', count: countB, accent: 'text-amber-300' },
              { id: 'C' as const, label: 'Tipo C (Casamentos)', count: countC, accent: 'text-indigo-300' },
              { id: 'SEM_ETIQUETA' as const, label: 'Sem Etiqueta', count: countSemEtiqueta, accent: 'text-slate-400' },
            ].map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setFilterTipo(card.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  filterTipo === card.id
                    ? 'bg-teal-500/10 border-teal-500/50'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-[11px] text-slate-400 block">{card.label}</span>
                <strong className={`text-xl font-extrabold ${card.accent}`}>{card.count}</strong>
              </button>
            ))}
          </div>

          {/* Search and Status Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Buscar por nome da música ou artista..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {(['TODOS', 'PRONTA', 'ENSAIANDO', 'SUGESTAO'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    filterStatus === st
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'bg-slate-900/60 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {st === 'TODOS' ? 'Todos Status' : STATUS_MUSICA_LABEL[st]}
                </button>
              ))}
            </div>
          </div>

          {/* Song Table */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950/60 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-5 py-4">Música / Artista</th>
                    <th className="px-4 py-4 text-center">Tom</th>
                    <th className="px-4 py-4">Etiquetas</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4">Duração</th>
                    <th className="px-4 py-4">Partitura / Cifra</th>
                    <th className="px-5 py-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredMusicas.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500 text-xs">
                        Nenhuma música cadastrada ou encontrada com esses filtros.
                      </td>
                    </tr>
                  ) : (
                    filteredMusicas.map((song) => (
                      <tr key={song.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
                              <FileMusic className="w-4 h-4" />
                            </div>
                            <div>
                              <strong className="text-white block font-medium">{song.titulo}</strong>
                              <span className="text-xs text-slate-400">{song.artista}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono font-bold text-xs">
                            {song.tom || '-'}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1">
                            {(song.tipos || []).length === 0 ? (
                              <span className="text-[11px] text-slate-500">Sem etiqueta</span>
                            ) : (
                              song.tipos.map((t) => (
                                <span
                                  key={t}
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                                    t === 'A'
                                      ? 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                                      : t === 'B'
                                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                        : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                  }`}
                                >
                                  {t}
                                </span>
                              ))
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4 text-xs">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              song.statusPreparo === 'PRONTA'
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                : song.statusPreparo === 'ENSAIANDO'
                                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                  : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {STATUS_MUSICA_LABEL[song.statusPreparo || 'PRONTA']}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-xs text-slate-400 font-mono">
                          {song.duracao || formatSegundosToMMSS(song.duracaoSegundos)}
                        </td>

                        <td className="px-4 py-4">
                          <button
                            onClick={() => handleOpenSongDoc(song)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                              song.documento
                                ? 'bg-teal-500/10 border-teal-500/30 text-teal-300 hover:bg-teal-500/20'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                            }`}
                          >
                            {song.documento ? (
                              <>
                                <FileCheck className="w-3.5 h-3.5 text-teal-400" />
                                <span>{song.documento.tipo.toUpperCase()} Anexo</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver Notas</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {song.linkYoutube && (
                              <a
                                href={song.linkYoutube}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded"
                                title="Abrir no YouTube"
                              >
                                <Play className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {song.linkCifra && (
                              <a
                                href={song.linkCifra}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-teal-400 hover:text-teal-300 hover:bg-teal-500/10 rounded"
                                title="Abrir Cifra Externa"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {isAdmin && (
                              <>
                                <button
                                  onClick={() => handleEditMusica(song)}
                                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded"
                                  title="Editar música"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(song.id, song.titulo)}
                                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Camada 2: Repertório-Modelo A, B ou C */
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                {modeloAtual?.nome || TIPO_REPERTORIO_LABEL[activeLayer]}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {isAdmin
                  ? 'Monte blocos, arraste ou use as setas para ordenar, marque reservas/bis e salve o modelo.'
                  : 'Modo leitura: visualize a ordem do show e clique no botão YouTube de qualquer música para estudar.'}
              </p>
            </div>
            {isAdmin && (
              <Button
                variant="primary"
                size="sm"
                isLoading={savingModelo}
                leftIcon={<Save className="w-3.5 h-3.5" />}
                onClick={handleSaveModelo}
              >
                Salvar Modelo {activeLayer}
              </Button>
            )}
          </div>

          {loadingModelo ? (
            <div className="p-12 text-center text-sm text-slate-400 bg-slate-900/60 rounded-2xl border border-slate-800">
              Carregando modelo...
            </div>
          ) : (
            <SetlistEditor
              blocos={modeloBlocos}
              itens={modeloItens}
              biblioteca={musicas}
              tipoPreferencial={activeLayer}
              isAdmin={isAdmin}
              onChange={(nextBlocos, nextItens) => {
                setModeloBlocos(nextBlocos)
                setModeloItens(nextItens)
              }}
            />
          )}
        </div>
      )}

      {/* Modal Nova / Editar Música */}
      {isModalOpen && isAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in"
        >
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Music2 className="w-4 h-4 text-teal-400" />
                {editingMusicaId ? 'Editar Música da Biblioteca' : 'Adicionar Música à Biblioteca'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <Input
                label="Nome da Música *"
                placeholder="Ex: Tempo Perdido"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                required
              />

              <Input
                label="Artista Original *"
                placeholder="Ex: Legião Urbana"
                value={artista}
                onChange={(e) => setArtista(e.target.value)}
                required
              />

              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="Tom da Banda *"
                  placeholder="Ex: C, Em, F#m"
                  value={tom}
                  onChange={(e) => setTom(e.target.value)}
                  required
                />
                <Input
                  label="Duração (mm:ss)"
                  placeholder="Ex: 04:15"
                  value={duracao}
                  onChange={(e) => setDuracao(e.target.value)}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">Status</label>
                  <select
                    value={statusPreparo}
                    onChange={(e) => setStatusPreparo(e.target.value as StatusMusica)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                  >
                    <option value="PRONTA">Pronta</option>
                    <option value="ENSAIANDO">Ensaiando</option>
                    <option value="SUGESTAO">Sugestão</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Etiquetas de Tipo (pode marcar mais de uma)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['A', 'B', 'C'] as const).map((t) => {
                    const active = tiposForm.includes(t)
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleToggleTipoForm(t)}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all ${
                          active
                            ? 'bg-[#0e6f5c]/25 border-[#0e6f5c] text-teal-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t === 'A' ? 'A • Pubs Rock' : t === 'B' ? 'B • Anos 80' : 'C • Casamentos'}
                      </button>
                    )
                  })}
                </div>
              </div>

              <Input
                label="Link do YouTube (Referência para estudo)"
                placeholder="https://www.youtube.com/watch?v=..."
                value={linkYoutube}
                onChange={(e) => setLinkYoutube(e.target.value)}
              />

              <Input
                label="Observações (opcional)"
                placeholder="Ex: Solo estendido no final, entrada após bateria"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
              />

              {/* Upload opcional de PDF ou Word (.docx) */}
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1">
                  Anexo Opcional (PDF / Word / TXT)
                </label>
                <div className="border border-dashed border-slate-700 rounded-xl p-3 bg-slate-950/60 hover:border-teal-500/50 transition-colors flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 truncate">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-teal-400 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="truncate text-left">
                      <p className="text-xs text-white truncate font-medium">
                        {documentoAnexo ? documentoAnexo.nome : 'Selecione um arquivo .pdf ou .docx'}
                      </p>
                    </div>
                  </div>
                  <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 font-semibold cursor-pointer shrink-0 transition-colors">
                    <span>{documentoAnexo ? 'Alterar' : 'Procurar'}</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc,.txt"
                      onChange={(e) => handleFileSelected(e, false)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="sticky bottom-0 bg-slate-900 flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingMusicaId ? 'Salvar Alterações' : 'Salvar Música'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Visualizador de Documento / Modo Palco */}
      {viewingDoc && (
        <VisualizadorDocumento
          titulo={viewingDoc.titulo}
          artista={viewingDoc.artista}
          arquivoTipo={viewingDoc.tipo}
          pdfUrl={viewingDoc.pdfUrl}
          textoConteudo={viewingDoc.textoConteudo}
          onClose={() => setViewingDoc(null)}
        />
      )}

      {/* Modal: Editar Folha 1 e Folha 2 do Modo Palco */}
      {isEditingStageSetlist && isAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditingStageSetlist(false)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[84vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-amber-400" />
                  Editar Setlist de Palco (Folha 1 &amp; Folha 2)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Cole o texto de cada folha. Linhas que começam com <strong>BLOCO</strong> viram títulos destacados automaticamente!
                </p>
              </div>
              <button
                onClick={() => setIsEditingStageSetlist(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStageSetlist} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-teal-300 mb-1.5">
                    Folha 1 (Blocos iniciais)
                  </label>
                  <textarea
                    rows={12}
                    value={folha1Draft}
                    onChange={(e) => setFolha1Draft(e.target.value)}
                    placeholder={'BLOCO The Best\nLeads to Madness (01)\nThe Best (02)\n\nBLOCO Break Free\nI Want to Break Free (10)'}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:ring-2 focus:ring-[#0e6f5c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-300 mb-1.5">
                    Folha 2 (Blocos finais)
                  </label>
                  <textarea
                    rows={12}
                    value={folha2Draft}
                    onChange={(e) => setFolha2Draft(e.target.value)}
                    placeholder={'BLOCO 80s Dance\nKarma Chameleon (36)\nFootloose (37)\n\nBLOCO 19 (FINAL)\nThe Final Countdown (34)'}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:ring-2 focus:ring-[#0e6f5c] focus:outline-none"
                  />
                </div>
              </div>

              <div className="sticky bottom-0 bg-slate-900 flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <Button variant="outline" size="sm" type="button" onClick={() => setIsEditingStageSetlist(false)}>
                  Cancelar
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Salvar Folhas de Palco
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Modo Palco (TV / Monitor / Tablet) */}
      {stageModeOpen && (
        <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col">
          {/* Top Stage Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-slate-950 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStageSheet('1')}
                className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all ${
                  stageSheet === '1'
                    ? 'bg-[#0e6f5c] text-white shadow-lg'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                Folha 1
              </button>
              <button
                type="button"
                onClick={() => setStageSheet('2')}
                className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all ${
                  stageSheet === '2'
                    ? 'bg-amber-600 text-white shadow-lg'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                Folha 2
              </button>
              <button
                type="button"
                onClick={() => setStageSheet('both')}
                className={`hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  stageSheet === 'both'
                    ? 'bg-indigo-600 text-white shadow-lg'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                2 Folhas (Lado a Lado)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-xl bg-slate-900 border border-slate-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setStageFontSize('sm')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${stageFontSize === 'sm' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setStageFontSize('md')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${stageFontSize === 'md' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => setStageFontSize('lg')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${stageFontSize === 'lg' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStageModeOpen(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 text-xs font-bold"
              >
                <X className="w-4 h-4" />
                Sair (Esc)
              </button>
            </div>
          </div>

          {/* Stage Content — Compacto em colunas para caber na tela, sem nunca cortar músicas */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-3">
            <div className={`grid gap-3 ${stageSheet === 'both' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
              {(['1', '2'] as const)
                .filter((sheet) => stageSheet === 'both' || stageSheet === sheet)
                .map((sheet) => {
                  const blocks = parseBlocks(sheet === '1' ? stageSetlist.folha1 : stageSetlist.folha2)
                  const isSheet1 = sheet === '1'
                  const gridCols =
                    stageSheet === 'both'
                      ? 'grid-cols-2 sm:grid-cols-3'
                      : blocks.length <= 6
                        ? 'grid-cols-2 sm:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                  const textSizeClass =
                    stageFontSize === 'sm'
                      ? 'text-[11px] leading-tight'
                      : stageFontSize === 'lg'
                        ? 'text-sm sm:text-base leading-snug'
                        : 'text-xs leading-tight'

                  return (
                    <div key={sheet} className="flex flex-col">
                      {stageSheet === 'both' && (
                        <div
                          className={`text-[11px] font-extrabold uppercase tracking-widest border-b pb-1 mb-2 shrink-0 ${
                            isSheet1 ? 'text-teal-400 border-teal-500/30' : 'text-amber-400 border-amber-500/30'
                          }`}
                        >
                          Folha {sheet}
                        </div>
                      )}
                      <div className={`grid ${gridCols} gap-1.5 items-start`}>
                        {blocks.map((blk, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-slate-950 border border-slate-800/90 px-2 py-1.5 space-y-0.5"
                          >
                            <div
                              className={`text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide border-l-3 pl-1.5 truncate ${
                                isSheet1 ? 'text-teal-300 border-teal-400' : 'text-amber-300 border-amber-400'
                              }`}
                            >
                              {blk.title}
                            </div>
                            <ul className="space-y-0 pl-1.5">
                              {blk.songs.map((song, sIdx) => (
                                <li key={sIdx} className={`font-semibold text-white truncate ${textSizeClass}`}>
                                  {song.replace(/\(([^)]+)\)/g, ' · [$1]')}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
