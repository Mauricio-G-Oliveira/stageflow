import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Calendar as CalendarIcon,
  Plus,
  Clock,
  MapPin,
  FileText,
  DollarSign,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Trash2,
  X,
  ExternalLink,
  Upload,
  Pencil,
  Music2,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import type { Evento, NovoEventoPayload, TipoEvento, StatusEvento, MusicoEscalado } from '../../types/evento'
import type { Musico } from '../../types/musico'
import type { TipoRepertorio } from '../../types/repertorio'
import { eventoService } from '../../services/eventoService'
import { musicoService } from '../../services/musicoService'
import { contratoService } from '../../services/contratoService'
import { TIPO_REPERTORIO_LABEL } from '../../utils/repertorioAbcUtils'
import { EventoRepertorioModal } from './EventoRepertorioModal'
import { Button } from '../../components/Button/Button'
import { Input } from '../../components/Input/Input'

export function AgendaPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [eventos, setEventos] = useState<Evento[]>([])
  const [musicos, setMusicos] = useState<Musico[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date())
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEvento, setEditingEvento] = useState<Evento | null>(null)
  const [viewingEvento, setViewingEvento] = useState<Evento | null>(null)
  const [repertorioEventoId, setRepertorioEventoId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'geral' | 'horarios' | 'financeiro' | 'equipe'>('geral')
  const [notification, setNotification] = useState<string | null>(null)

  // Form State
  const [titulo, setTitulo] = useState('')
  const [tipoEvento, setTipoEvento] = useState<TipoEvento>('casamento')
  const [tipoRepertorio, setTipoRepertorio] = useState<TipoRepertorio>('A')
  const [dataEvento, setDataEvento] = useState(selectedDate)
  const [status, setStatus] = useState<StatusEvento>('confirmado')

  // Horários de Palco
  const [horarioMontagem, setHorarioMontagem] = useState('16:00')
  const [horarioPassagemSom, setHorarioPassagemSom] = useState('18:00')
  const [horarioInicioShow, setHorarioInicioShow] = useState('22:00')
  const [tempoShowMinutos, setTempoShowMinutos] = useState(180)
  const [numeroSets, setNumeroSets] = useState(2)
  const [intervaloMinutos, setIntervaloMinutos] = useState(20)

  // Local & Logística
  const [localNome, setLocalNome] = useState('')
  const [endereco, setEndereco] = useState('')
  const [cidade, setCidade] = useState('')
  const [estado, setEstado] = useState('')
  const [linkMapa, setLinkMapa] = useState('')
  const [temConsumacao, setTemConsumacao] = useState(false)

  // Contratante
  const [contratanteNome, setContratanteNome] = useState('')
  const [contratanteTelefone, setContratanteTelefone] = useState('')
  const [contratanteEmail, setContratanteEmail] = useState('')
  const [contratanteDocumento, setContratanteDocumento] = useState('')

  // Quem Fechou o Show
  const [fechadoPorNome, setFechadoPorNome] = useState('Mauricio G. Oliveira')
  const [comissaoPorcentagem, setComissaoPorcentagem] = useState(10)

  // Financeiro (Valor total do contrato + 10% comissão)
  const [cacheTotal, setCacheTotal] = useState(0)
  const [valorSinal, setValorSinal] = useState(0)
  const [dataVencimentoSinal, setDataVencimentoSinal] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<'pix' | 'transferencia' | 'dinheiro'>('pix')
  const [chavePix, setChavePix] = useState('mauriciogoulart.deoliveira37@gmail.com')

  // PDF do Repertório do Show & Equipe
  const [repertorioPdfNome, setRepertorioPdfNome] = useState('')
  const [repertorioPdfUrl, setRepertorioPdfUrl] = useState('')
  const [musicosEscalados, setMusicosEscalados] = useState<MusicoEscalado[]>([])
  const [equipamentos, setEquipamentos] = useState<string[]>([])
  const [observacoes, setObservacoes] = useState('')

  const loadAll = async () => {
    const evts = await eventoService.listarTodos()
    const mus = await musicoService.listarTodos()
    setEventos(evts)
    setMusicos(mus)

    const editId = (location.state as { editEventoId?: string } | null)?.editEventoId
    if (editId) {
      const target = evts.find((e) => e.id === editId)
      if (target) {
        setSelectedDate(target.data)
        setCurrentMonth(new Date(target.data + 'T12:00:00'))
        handleEditModal(target)
        window.history.replaceState({}, document.title)
      }
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  // Auto calculate 10% comissão (sem divisão automática por músico)
  const comissaoValor = Math.round((cacheTotal * comissaoPorcentagem) / 100)
  const cacheAposComissao = cacheTotal - comissaoValor

  const handleOpenNewModal = (dateStr?: string) => {
    setEditingEvento(null)
    setTitulo('')
    setTipoEvento('casamento')
    setTipoRepertorio('C')
    setDataEvento(dateStr || selectedDate)
    setStatus('confirmado')
    setHorarioMontagem('18:00')
    setHorarioPassagemSom('19:00')
    setHorarioInicioShow('21:00')
    setTempoShowMinutos(180)
    setNumeroSets(2)
    setIntervaloMinutos(20)
    setLocalNome('')
    setEndereco('')
    setCidade('')
    setEstado('')
    setLinkMapa('')
    setTemConsumacao(false)
    setContratanteNome('')
    setContratanteTelefone('')
    setContratanteEmail('')
    setContratanteDocumento('')
    setFechadoPorNome('Mauricio G. Oliveira')
    setComissaoPorcentagem(10)
    setCacheTotal(0)
    setValorSinal(0)
    setDataVencimentoSinal(dateStr || selectedDate)
    setRepertorioPdfNome('')
    setRepertorioPdfUrl('')
    setObservacoes('')

    // Popula apenas com os integrantes reais cadastrados (se houver)
    const escaladosReais: MusicoEscalado[] = musicos
      .filter((m) => m.status === 'ativo')
      .map((m) => ({
        musicoId: m.id,
        nome: m.nome,
        instrumento: m.instrumentoPrincipal,
        cache: 0,
        confirmado: true,
      }))
    setMusicosEscalados(escaladosReais)
    setActiveTab('geral')
    setIsModalOpen(true)
  }

  const handleEditModal = (evt: Evento) => {
    setEditingEvento(evt)
    setTitulo(evt.titulo)
    setTipoEvento(evt.tipoEvento)
    setTipoRepertorio(evt.tipoRepertorio || 'A')
    setDataEvento(evt.data)
    setStatus(evt.status)
    setHorarioMontagem(evt.horarioMontagem)
    setHorarioPassagemSom(evt.horarioPassagemSom)
    setHorarioInicioShow(evt.horarioInicioShow)
    setTempoShowMinutos(evt.tempoShowMinutos)
    setNumeroSets(evt.numeroSets)
    setIntervaloMinutos(evt.intervaloMinutos)
    setLocalNome(evt.localNome)
    setEndereco(evt.endereco)
    setCidade(evt.cidade)
    setEstado(evt.estado)
    setLinkMapa(evt.linkMapa || '')
    setTemConsumacao(Boolean(evt.temConsumacao))
    setContratanteNome(evt.contratanteNome)
    setContratanteTelefone(evt.contratanteTelefone)
    setContratanteEmail(evt.contratanteEmail || '')
    setContratanteDocumento(evt.contratanteDocumento || '')
    setFechadoPorNome(evt.fechadoPor?.nome || 'Mauricio G. Oliveira')
    setComissaoPorcentagem(evt.fechadoPor?.comissaoPorcentagem ?? 10)
    setCacheTotal(evt.cacheTotal)
    setValorSinal(evt.valorSinal)
    setDataVencimentoSinal(evt.dataVencimentoSinal || evt.data)
    setRepertorioPdfNome(evt.repertorioPdfNome || '')
    setRepertorioPdfUrl(evt.repertorioPdfUrl || '')
    setMusicosEscalados(evt.musicosEscalados)
    setEquipamentos(evt.equipamentos || [])
    setObservacoes(evt.observacoes || '')
    setActiveTab('geral')
    setIsModalOpen(true)
  }

  const handlePdfUpload = (file: File) => {
    if (file.size > 3 * 1024 * 1024) {
      alert('O PDF deve ter no máximo 3 MB para salvar gratuitamente no sistema.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setRepertorioPdfNome(file.name)
      setRepertorioPdfUrl(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleSaveEvento = async (e: FormEvent) => {
    e.preventDefault()

    if (!titulo.trim() || !dataEvento || !localNome.trim() || !contratanteNome.trim()) {
      alert('Por favor, preencha o título do evento, data, local e nome do contratante.')
      return
    }

    const payload: NovoEventoPayload = {
      titulo: titulo.trim(),
      tipoEvento,
      tipoRepertorio,
      data: dataEvento,
      status,
      horarioMontagem,
      horarioPassagemSom,
      horarioInicioShow,
      tempoShowMinutos,
      numeroSets,
      intervaloMinutos,
      localNome: localNome.trim(),
      endereco: endereco.trim(),
      cidade: cidade.trim(),
      estado: estado.trim(),
      linkMapa: linkMapa.trim() || undefined,
      temConsumacao,
      contratanteNome: contratanteNome.trim(),
      contratanteTelefone: contratanteTelefone.trim(),
      contratanteEmail: contratanteEmail.trim() || undefined,
      contratanteDocumento: contratanteDocumento.trim() || undefined,
      fechadoPor: {
        nome: fechadoPorNome.trim(),
        comissaoPorcentagem,
        comissaoValor,
      },
      cacheTotal,
      cachePorMusico: 0,
      valorSinal,
      dataVencimentoSinal,
      formaPagamento,
      chavePixPagamento: chavePix,
      musicosEscalados,
      repertorioPdfNome: repertorioPdfNome || undefined,
      repertorioPdfUrl: repertorioPdfUrl || undefined,
      equipamentos,
      observacoes,
    }

    if (editingEvento) {
      await eventoService.atualizar(editingEvento.id, payload)
      setNotification('Evento atualizado com sucesso!')
    } else {
      await eventoService.criar(payload)
      setNotification('Novo evento adicionado à agenda!')
    }

    await loadAll()
    setIsModalOpen(false)
    setTimeout(() => setNotification(null), 4000)
  }

  const handleDeleteEvento = async (id: string, nome: string) => {
    if (window.confirm(`Excluir o evento "${nome}" da agenda?`)) {
      await eventoService.excluir(id)
      await loadAll()
      setNotification(`Evento "${nome}" excluído.`)
      setTimeout(() => setNotification(null), 3000)
    }
  }

  const handleGerarContratoDireto = async (evt: Evento) => {
    const payload = contratoService.gerarContratoDeEvento(evt, evt.tipoEvento === 'casamento' ? 'casamento' : 'festa_fechada')
    await contratoService.salvar(payload)
    navigate('/contratos')
  }

  // Calendar calculations
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDayIndex = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ]

  const calendarDays = []
  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push(null)
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateFormatted = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    calendarDays.push({
      day: d,
      dateString: dateFormatted,
      events: eventos.filter((e) => e.data === dateFormatted),
    })
  }

  // Filter events for selected date or show upcoming
  const eventsForSelectedDate = eventos.filter((e) => e.data === selectedDate)

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CalendarIcon className="w-6 h-6 text-[#0e6f5c]" />
            Agenda & Cronograma de Shows
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Controle de datas, horários de passagem de som, montagem, cachês e quem fechou cada show.
          </p>
        </div>

        {isAdmin && (
          <Button
            variant="primary"
            onClick={() => handleOpenNewModal(selectedDate)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Novo Evento
          </Button>
        )}
      </div>

      {notification && (
        <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Main Grid: Interactive Calendar on Left, Events of the Day on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar Card (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">
                {monthNames[month]} {year}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Hoje
              </button>
              <button
                onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400 py-1">
            <span>Dom</span>
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((item, index) => {
              if (!item) {
                return <div key={`empty-${index}`} className="h-20 rounded-xl bg-slate-950/20" />
              }

              const isSelected = item.dateString === selectedDate
              const isToday = item.dateString === new Date().toISOString().split('T')[0]
              const hasEvents = item.events.length > 0

              return (
                <div
                  key={item.dateString}
                  onClick={() => setSelectedDate(item.dateString)}
                  className={`h-20 p-1.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#0e6f5c] bg-[#0e6f5c]/15 ring-2 ring-[#0e6f5c]/30'
                      : isToday
                      ? 'border-indigo-500/40 bg-slate-800/60'
                      : 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold ${
                        isSelected
                          ? 'text-teal-300'
                          : isToday
                          ? 'text-indigo-400 font-extrabold'
                          : 'text-slate-300'
                      }`}
                    >
                      {item.day}
                    </span>
                    {hasEvents && (
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                    )}
                  </div>

                  <div className="space-y-0.5 overflow-hidden">
                    {item.events.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className="text-[9px] font-medium truncate px-1 py-0.5 rounded bg-teal-600/30 text-teal-200 border border-teal-500/30"
                        title={ev.titulo}
                      >
                        {ev.horarioInicioShow} {ev.titulo}
                      </div>
                    ))}
                    {item.events.length > 2 && (
                      <span className="text-[9px] text-slate-400 font-semibold block">
                        +{item.events.length - 2} mais
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Selected Date Details / Timeline (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs text-slate-400">Eventos para o dia:</span>
                <h3 className="text-base font-bold text-white capitalize">
                  {new Date(selectedDate + 'T00:00:00').toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </h3>
              </div>
              {isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenNewModal(selectedDate)}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Adicionar
                </Button>
              )}
            </div>

            {/* List for the selected day */}
            <div className="pt-4 space-y-3">
              {eventsForSelectedDate.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <CalendarIcon className="w-9 h-9 text-slate-700 mx-auto" />
                  <p className="text-xs text-slate-400">Nenhum show marcado para esta data.</p>
                  {isAdmin && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenNewModal(selectedDate)}
                      className="text-teal-400 hover:text-teal-300 text-xs"
                    >
                      + Agendar show neste dia
                    </Button>
                  )}
                  {eventos.length > 0 && (
                    <div className="pt-3 border-t border-slate-800/80 text-left space-y-2">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Shows agendados ({eventos.length}) — clique para ver detalhes:
                      </span>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {eventos.map((evt) => (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={() => {
                              setSelectedDate(evt.data)
                              setCurrentMonth(new Date(evt.data + 'T12:00:00'))
                              setViewingEvento(evt)
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-teal-500/40 transition-all flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-white block truncate">{evt.titulo}</span>
                              <span className="text-[11px] text-slate-400 block truncate">
                                {evt.localNome || 'Local a definir'} • Show {evt.horarioInicioShow}
                              </span>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-teal-500/10 text-teal-300 border border-teal-500/20">
                              {new Date(evt.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                eventsForSelectedDate.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-teal-500/40 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-400 border border-teal-500/20">
                            {evt.tipoEvento.replace('_', ' ')}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                              evt.temConsumacao
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {evt.temConsumacao ? 'Consumação: Sim' : 'Consumação: Não'}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white mt-1.5">{evt.titulo}</h4>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEditModal(evt)}
                            className="p-1.5 text-slate-400 hover:text-white rounded"
                            title="Editar"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEvento(evt.id, evt.titulo)}
                            className="p-1.5 text-slate-400 hover:text-red-400 rounded"
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Stage Timeline Badges */}
                    <div className="grid grid-cols-4 gap-1.5 p-2 rounded-lg bg-slate-900 border border-slate-800/80 text-[11px]">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Chegada</span>
                        <strong className="text-slate-200">{evt.horarioMontagem}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Passagem</span>
                        <strong className="text-slate-200">{evt.horarioPassagemSom}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Show</span>
                        <strong className="text-teal-400">{evt.horarioInicioShow}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Duração</span>
                        <strong className="text-slate-200">
                          {Math.floor(evt.tempoShowMinutos / 60)}h{evt.tempoShowMinutos % 60 ? `${evt.tempoShowMinutos % 60}m` : ''}
                        </strong>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-400">
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>
                            {evt.localNome}
                            {evt.cidade ? ` • ${evt.cidade}` : ''}
                            {evt.estado ? `/${evt.estado}` : ''}
                          </span>
                        </p>
                        {evt.linkMapa && (
                          <a
                            href={evt.linkMapa}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-400 hover:text-teal-300 shrink-0"
                          >
                            <span>Mapa</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <p className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <DollarSign className="w-3.5 h-3.5" />
                        Cachê Total: R$ {evt.cacheTotal.toLocaleString('pt-BR')}
                      </p>

                      <p className="flex items-center gap-1.5 text-slate-300">
                        <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
                        Fechado por: <strong className="text-white">{evt.fechadoPor?.nome}</strong>
                        {evt.fechadoPor?.comissaoValor ? (
                          <span className="text-[10px] text-amber-300">
                            (Comissão 10%: R$ {evt.fechadoPor.comissaoValor.toLocaleString('pt-BR')})
                          </span>
                        ) : null}
                      </p>

                      {evt.repertorioPdfUrl && (
                        <div className="pt-1">
                          <a
                            href={evt.repertorioPdfUrl}
                            download={evt.repertorioPdfNome || 'repertorio-show.pdf'}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-300 hover:bg-teal-500/20 text-[11px] font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Repertório PDF: {evt.repertorioPdfNome || 'Baixar PDF'}</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-end">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleGerarContratoDireto(evt)}
                          leftIcon={<FileText className="w-3.5 h-3.5" />}
                          className="text-xs py-1.5 px-3 bg-teal-600 hover:bg-teal-700"
                        >
                          Gerar Contrato
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick summary footer */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Total de shows na agenda:</span>
            <strong className="text-white">{eventos.length} evento(s)</strong>
          </div>
        </div>
      </div>

      {/* Lista completa de todos os shows agendados (independe do mês/dia selecionado no calendário) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-teal-400" />
              Todos os Shows na Agenda ({eventos.length})
            </h2>
            <p className="text-xs text-slate-400">
              Clique em qualquer show para abrir os detalhes completos no calendário acima.
            </p>
          </div>
        </div>

        {eventos.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            Nenhum show cadastrado na agenda ainda.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {eventos.map((evt) => (
              <div
                key={evt.id}
                onClick={() => {
                  setSelectedDate(evt.data)
                  setCurrentMonth(new Date(evt.data + 'T12:00:00'))
                  setViewingEvento(evt)
                }}
                className={`cursor-pointer p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                  selectedDate === evt.data
                    ? 'bg-teal-500/10 border-teal-500/50'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{evt.titulo}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/20">
                      {new Date(evt.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1 text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-teal-400" />
                      Chegada {evt.horarioMontagem} • Passagem {evt.horarioPassagemSom} • Show {evt.horarioInicioShow}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      {evt.localNome}{evt.cidade ? ` (${evt.cidade})` : ''}
                    </span>
                    <span>
                      Consumação: <strong className="text-slate-200">{evt.temConsumacao ? 'Sim' : 'Não'}</strong>
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                  {evt.linkMapa && (
                    <a
                      href={evt.linkMapa}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-[11px] font-semibold"
                    >
                      <MapPin className="w-3 h-3" />
                      Mapa
                    </a>
                  )}
                  {evt.repertorioPdfUrl && (
                    <a
                      href={evt.repertorioPdfUrl}
                      download={evt.repertorioPdfNome || 'repertorio-show.pdf'}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 text-[11px] font-semibold"
                    >
                      <FileText className="w-3 h-3" />
                      PDF do Show
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setRepertorioEventoId(evt.id)
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0e6f5c]/20 border border-[#0e6f5c]/40 hover:bg-[#0e6f5c]/30 text-teal-300 text-[11px] font-semibold"
                  >
                    <Music2 className="w-3 h-3" />
                    Repertório {evt.tipoRepertorio ? `(${evt.tipoRepertorio})` : 'do Show'}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleEditModal(evt)
                      }}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL: Detalhes do Show (para todos os usuários) */}
      {viewingEvento && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingEvento(null)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in"
        >
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 inline-block mb-1.5">
                  {new Date(viewingEvento.data + 'T00:00:00').toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <h3 className="text-lg font-bold text-white">{viewingEvento.titulo}</h3>
                <p className="text-xs text-slate-400 capitalize">
                  {viewingEvento.tipoEvento.replace('_', ' ')} •{' '}
                  {viewingEvento.status === 'confirmado'
                    ? 'Confirmado'
                    : viewingEvento.status === 'orcamento'
                      ? 'Em negociação'
                      : viewingEvento.status}
                </p>
              </div>
              <button
                onClick={() => setViewingEvento(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Chegada / Montagem</span>
                <strong className="text-white text-sm">{viewingEvento.horarioMontagem}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Passagem de Som</span>
                <strong className="text-white text-sm">{viewingEvento.horarioPassagemSom}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Início do Show</span>
                <strong className="text-teal-300 text-sm">{viewingEvento.horarioInicioShow}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Duração</span>
                <strong className="text-white text-sm">
                  {Math.round(((viewingEvento.tempoShowMinutos || 180) / 60) * 10) / 10}h
                </strong>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-start gap-2 text-slate-300">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">{viewingEvento.localNome || 'Local a definir'}</strong>
                  <span className="text-slate-400">
                    {[viewingEvento.endereco, viewingEvento.cidade, viewingEvento.estado].filter(Boolean).join(' • ') || 'Endereço não informado'}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-slate-300">
                <span>
                  Consumação para a banda:{' '}
                  <strong className="text-white">{viewingEvento.temConsumacao ? 'Sim' : 'Não'}</strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {viewingEvento.linkMapa && (
                  <a
                    href={viewingEvento.linkMapa}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir Localização no Mapa
                  </a>
                )}
                {viewingEvento.repertorioPdfUrl && (
                  <a
                    href={viewingEvento.repertorioPdfUrl}
                    download={viewingEvento.repertorioPdfNome || 'repertorio-show.pdf'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 hover:bg-teal-500/25 font-semibold"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {viewingEvento.repertorioPdfNome || 'Baixar Repertório PDF'}
                  </a>
                )}
              </div>
            </div>

            {viewingEvento.observacoes && (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Observações</span>
                {viewingEvento.observacoes}
              </div>
            )}

            {isAdmin && (
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Valor Total do Contrato:</span>
                  <strong className="text-emerald-400 text-sm">
                    R$ {viewingEvento.cacheTotal.toLocaleString('pt-BR')}
                  </strong>
                </div>
                {viewingEvento.fechadoPor?.nome && (
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Fechado por: <strong>{viewingEvento.fechadoPor.nome}</strong></span>
                    <span className="text-amber-300">
                      Comissão (10%): R$ {(viewingEvento.fechadoPor.comissaoValor || 0).toLocaleString('pt-BR')}
                    </span>
                  </div>
                )}
                {viewingEvento.contratanteNome && (
                  <div className="text-slate-400 pt-1 border-t border-slate-800/80">
                    Contratante: <strong className="text-slate-200">{viewingEvento.contratanteNome}</strong>
                    {viewingEvento.contratanteTelefone ? ` • ${viewingEvento.contratanteTelefone}` : ''}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Music2 className="w-3.5 h-3.5" />}
                onClick={() => {
                  const targetId = viewingEvento.id
                  setViewingEvento(null)
                  setRepertorioEventoId(targetId)
                }}
              >
                Repertório do Show
              </Button>
              {isAdmin && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = viewingEvento
                      setViewingEvento(null)
                      handleEditModal(target)
                    }}
                  >
                    Editar Show
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<FileText className="w-3.5 h-3.5" />}
                    onClick={() => {
                      const target = viewingEvento
                      setViewingEvento(null)
                      handleGerarContratoDireto(target)
                    }}
                  >
                    Gerar Contrato
                  </Button>
                </>
              )}
              <Button variant="ghost" size="sm" onClick={() => setViewingEvento(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Criar / Editar Evento */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false)
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in"
        >
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-teal-400" />
                  {editingEvento ? 'Editar Evento da Agenda' : 'Cadastrar Novo Evento / Show'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure cronograma de palco, cachê, quem fechou e escalação dos 5+ músicos.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs in Modal */}
            <div className="flex gap-2 border-b border-slate-800 pb-2">
              {[
                { id: 'geral', label: '1. Geral & Local' },
                { id: 'horarios', label: '2. Horários de Palco' },
                { id: 'financeiro', label: '3. Cachê & Quem Fechou' },
                { id: 'equipe', label: '4. Músicos & Rider' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === tab.id
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveEvento} className="space-y-4">
              {/* TAB 1: GERAL & LOCAL */}
              {activeTab === 'geral' && (
                <div className="space-y-4 animate-in fade-in">
                  <Input
                    label="Nome / Título do Evento *"
                    placeholder="Ex: Casamento Fernanda & Pedro"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    required
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                        Tipo de Evento *
                      </label>
                      <select
                        value={tipoEvento}
                        onChange={(e) => setTipoEvento(e.target.value as TipoEvento)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="casamento">Casamento</option>
                        <option value="festa_fechada">Festa Fechada</option>
                        <option value="aniversario">Aniversário</option>
                        <option value="corporativo">Corporativo</option>
                        <option value="show_publico">Show Público / Festival</option>
                        <option value="bar_restaurante">Bar / Restaurante</option>
                        <option value="outro">Outro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                        Tipo de Repertório
                      </label>
                      <select
                        value={tipoRepertorio}
                        onChange={(e) => setTipoRepertorio(e.target.value as TipoRepertorio)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="A">{TIPO_REPERTORIO_LABEL.A}</option>
                        <option value="B">{TIPO_REPERTORIO_LABEL.B}</option>
                        <option value="C">{TIPO_REPERTORIO_LABEL.C}</option>
                      </select>
                    </div>

                    <Input
                      label="Data do Evento *"
                      type="date"
                      value={dataEvento}
                      onChange={(e) => setDataEvento(e.target.value)}
                      required
                    />

                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                        Status do Evento
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as StatusEvento)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="confirmado">Confirmado</option>
                        <option value="orcamento">Em Orçamento</option>
                        <option value="realizado">Realizado</option>
                        <option value="cancelado">Cancelado</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Local / Espaço *"
                      placeholder="Ex: Buffet Torres / Sítio das Palmeiras"
                      value={localNome}
                      onChange={(e) => setLocalNome(e.target.value)}
                      required
                    />
                    <Input
                      label="Endereço Completo"
                      placeholder="Rua, Número, Bairro"
                      value={endereco}
                      onChange={(e) => setEndereco(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Cidade"
                      placeholder="Ex: São Paulo"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                    />
                    <Input
                      label="Estado (UF)"
                      placeholder="SP"
                      value={estado}
                      onChange={(e) => setEstado(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <Input
                      label="Link do Mapa (Google Maps / Waze)"
                      placeholder="https://maps.google.com/..."
                      value={linkMapa}
                      onChange={(e) => setLinkMapa(e.target.value)}
                    />

                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                        Consumação no Local
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setTemConsumacao(true)}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                            temConsumacao
                              ? 'bg-[#0e6f5c] border-[#0e6f5c] text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          Tem Consumação
                        </button>
                        <button
                          type="button"
                          onClick={() => setTemConsumacao(false)}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                            !temConsumacao
                              ? 'bg-slate-800 border-slate-700 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          Não Tem
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                    <Input
                      label="Nome do Contratante *"
                      placeholder="Nome do cliente responsável"
                      value={contratanteNome}
                      onChange={(e) => setContratanteNome(e.target.value)}
                      required
                    />
                    <Input
                      label="WhatsApp / Telefone Contratante"
                      placeholder="(11) 98765-4321"
                      value={contratanteTelefone}
                      onChange={(e) => setContratanteTelefone(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: HORÁRIOS DE PALCO */}
              {activeTab === 'horarios' && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs text-teal-300 flex items-start gap-2">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Cronograma operacional indispensável para bandas de 5+ músicos: garanta que a passagem de som ocorra com antecedência.
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <Input
                      label="Horário Montagem (Setup) *"
                      type="time"
                      value={horarioMontagem}
                      onChange={(e) => setHorarioMontagem(e.target.value)}
                      required
                    />
                    <Input
                      label="Passagem de Som (Soundcheck) *"
                      type="time"
                      value={horarioPassagemSom}
                      onChange={(e) => setHorarioPassagemSom(e.target.value)}
                      required
                    />
                    <Input
                      label="Horário de Início do Show *"
                      type="time"
                      value={horarioInicioShow}
                      onChange={(e) => setHorarioInicioShow(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <Input
                      label="Duração Total (Minutos)"
                      type="number"
                      step="15"
                      value={tempoShowMinutos}
                      onChange={(e) => setTempoShowMinutos(Number(e.target.value))}
                    />
                    <Input
                      label="Número de Sets"
                      type="number"
                      min="1"
                      max="5"
                      value={numeroSets}
                      onChange={(e) => setNumeroSets(Number(e.target.value))}
                    />
                    <Input
                      label="Intervalo (Minutos)"
                      type="number"
                      step="5"
                      value={intervaloMinutos}
                      onChange={(e) => setIntervaloMinutos(Number(e.target.value))}
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">Resumo do Tempo de Palco:</span>
                    <p className="text-white">
                      Show de <strong>{Math.floor(tempoShowMinutos / 60)}h{tempoShowMinutos % 60 ? (tempoShowMinutos % 60) + 'm' : ''}</strong> divididos em{' '}
                      <strong>{numeroSets} sets</strong> com intervalo de <strong>{intervaloMinutos} minutos</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: FINANCEIRO & QUEM FECHOU */}
              {activeTab === 'financeiro' && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="p-4 rounded-xl bg-slate-950 border-2 border-indigo-500/40 space-y-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-indigo-400" />
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Quem fechou este show na banda?
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-200 mb-1">
                          Integrante / Músico Responsável *
                        </label>
                        <select
                          value={fechadoPorNome}
                          onChange={(e) => setFechadoPorNome(e.target.value)}
                          className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                        >
                          <option value="Mauricio G. Oliveira">Mauricio G. Oliveira</option>
                          {musicos
                            .filter((m) => m.nome !== 'Mauricio G. Oliveira')
                            .map((m) => (
                              <option key={m.id} value={m.nome}>
                                {m.nome} ({m.instrumentoPrincipal})
                              </option>
                            ))}
                        </select>
                      </div>

                      <Input
                        label="% Comissão de Captação (Opcional)"
                        type="number"
                        min="0"
                        max="50"
                        value={comissaoPorcentagem}
                        onChange={(e) => setComissaoPorcentagem(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Cachê Total do Show (R$) *"
                      type="number"
                      step="100"
                      value={cacheTotal}
                      onChange={(e) => setCacheTotal(Number(e.target.value))}
                      required
                    />
                    <Input
                      label="Valor do Sinal / Entrada (R$)"
                      type="number"
                      step="100"
                      value={valorSinal}
                      onChange={(e) => setValorSinal(Number(e.target.value))}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1">
                        Forma de Pagamento
                      </label>
                      <select
                        value={formaPagamento}
                        onChange={(e) => setFormaPagamento(e.target.value as 'pix' | 'transferencia' | 'dinheiro')}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="pix">PIX</option>
                        <option value="transferencia">Transferência Bancária</option>
                        <option value="dinheiro">Dinheiro em Espécie</option>
                      </select>
                    </div>

                    <Input
                      label="Chave PIX da Banda"
                      placeholder="E-mail, CPF ou Telefone"
                      value={chavePix}
                      onChange={(e) => setChavePix(e.target.value)}
                    />
                  </div>

                  {/* Automatic 10% Commission Preview (sem divisão por músico) */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Valor Total do Contrato:</span>
                      <strong className="text-white">R$ {cacheTotal.toLocaleString('pt-BR')}</strong>
                    </div>
                    {comissaoPorcentagem > 0 && (
                      <div className="flex justify-between items-center text-amber-300">
                        <span>Comissão {fechadoPorNome} ({comissaoPorcentagem}%):</span>
                        <strong>- R$ {comissaoValor.toLocaleString('pt-BR')}</strong>
                      </div>
                    )}
                    <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-teal-400 font-bold text-sm">
                      <span>Saldo Líquido após Comissão:</span>
                      <span>R$ {cacheAposComissao.toLocaleString('pt-BR')}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: PDF REPERTÓRIO & EQUIPE */}
              {activeTab === 'equipe' && (
                <div className="space-y-4 animate-in fade-in">
                  {/* PDF do Repertório deste Show */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-bold text-white">
                          PDF do Repertório deste Show
                        </label>
                        <p className="text-[11px] text-slate-400">
                          Anexe ou substitua o PDF específico deste show (até 3 MB).
                        </p>
                      </div>
                      {repertorioPdfUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setRepertorioPdfNome('')
                            setRepertorioPdfUrl('')
                          }}
                          className="text-xs text-red-400 hover:text-red-300 font-semibold"
                        >
                          Remover PDF
                        </button>
                      )}
                    </div>

                    {repertorioPdfUrl ? (
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-teal-500/10 border border-teal-500/30 text-xs">
                        <span className="text-teal-300 font-medium truncate">
                          {repertorioPdfNome || 'repertorio-show.pdf'}
                        </span>
                        <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold shrink-0">
                          Trocar PDF
                          <input
                            type="file"
                            accept=".pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handlePdfUpload(file)
                            }}
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-700 hover:border-teal-500 cursor-pointer text-xs text-slate-300 hover:text-white transition-colors">
                        <Upload className="w-4 h-4 text-teal-400" />
                        <span>Selecionar PDF do Repertório (.pdf)</span>
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handlePdfUpload(file)
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-2">
                      Integrantes Cadastrados ({musicosEscalados.length}):
                    </label>
                    {musicosEscalados.length === 0 ? (
                      <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-950 border border-slate-800">
                        Nenhum integrante cadastrado ainda em Músicos & Equipe.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {musicosEscalados.map((item, idx) => (
                          <div
                            key={item.musicoId || idx}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                          >
                            <div>
                              <span className="font-bold text-white block">{item.nome}</span>
                              <span className="text-slate-400 text-[11px]">{item.instrumento}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Observações Técnicas / Equipamentos
                    </label>
                    <textarea
                      value={equipamentos.join(', ')}
                      onChange={(e) => setEquipamentos(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-800 bg-slate-950 text-white"
                      rows={2}
                      placeholder="Ex: Sistema de PA, Mesa de som..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Observações Especiais do Palco / Camarim
                    </label>
                    <textarea
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-800 bg-slate-950 text-white"
                      rows={2}
                      placeholder="Ex: Montagem antecipada, alimentação vegetariana para o baixista, voltagem 220v"
                    />
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </Button>
                <div className="flex gap-2">
                  <Button variant="primary" size="sm" type="submit">
                    {editingEvento ? 'Salvar Alterações' : 'Adicionar Evento'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL: Repertório do Show (A/B/C + Blocos + PDF) */}
      {repertorioEventoId && (
        <EventoRepertorioModal
          eventoId={repertorioEventoId}
          isAdmin={isAdmin}
          onClose={() => setRepertorioEventoId(null)}
          onSaved={loadAll}
        />
      )}
    </div>
  )
}
