import { useState, useEffect } from 'react'
import { X, Copy, FileText, AlertTriangle, CheckCircle2, Save } from 'lucide-react'
import type {
  EventoRepertorio,
  Musica,
  RepertorioBloco,
  RepertorioItem,
  TipoRepertorio,
} from '../../types/repertorio'
import { repertorioService } from '../../services/repertorioService'
import {
  TIPO_REPERTORIO_LABEL,
  calcularDuracaoPrincipalSegundos,
  compararTempoShow,
  formatSegundosExtenso,
} from '../../utils/repertorioAbcUtils'
import { gerarPdfRepertorioEvento } from '../../utils/repertorioPdfHelper'
import { SetlistEditor } from '../../components/Repertorio/SetlistEditor'
import { Button } from '../../components/Button/Button'

interface EventoRepertorioModalProps {
  eventoId: string
  isAdmin: boolean
  onClose: () => void
  onSaved?: () => void
}

export function EventoRepertorioModal({ eventoId, isAdmin, onClose, onSaved }: EventoRepertorioModalProps) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [data, setData] = useState<EventoRepertorio | null>(null)
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoRepertorio>('A')
  const [blocos, setBlocos] = useState<RepertorioBloco[]>([])
  const [itens, setItens] = useState<RepertorioItem[]>([])
  const [biblioteca, setBiblioteca] = useState<Musica[]>([])
  const [feedback, setFeedback] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [rep, songs] = await Promise.all([
        repertorioService.obterRepertorioEvento(eventoId),
        repertorioService.listarTodas(),
      ])
      setData(rep)
      setTipoSelecionado(rep.tipoRepertorio || 'A')
      setBlocos(rep.blocos.length > 0 ? rep.blocos : [{ id: 'blk-init', nome: 'Bloco 1', ordem: 0 }])
      setItens(rep.itens)
      setBiblioteca(songs)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [eventoId])

  const duracaoAtualSeg = calcularDuracaoPrincipalSegundos(itens)
  const comparacao = compararTempoShow(duracaoAtualSeg, data?.tempoShowMinutos || 180)

  const handleCopiarModelo = async () => {
    if (itens.length > 0) {
      const ok = window.confirm(
        `Este show já possui ${itens.length} música(s). Deseja substituir pelo ${TIPO_REPERTORIO_LABEL[tipoSelecionado]}?`
      )
      if (!ok) return
    }
    setSaving(true)
    try {
      const rep = await repertorioService.copiarModeloParaEvento(eventoId, tipoSelecionado)
      setData(rep)
      setBlocos(rep.blocos)
      setItens(rep.itens)
      setFeedback(`Modelo ${tipoSelecionado} copiado para este evento!`)
      setTimeout(() => setFeedback(null), 3500)
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }

  const handleSalvar = async () => {
    setSaving(true)
    try {
      const saved = await repertorioService.salvarRepertorioEvento(eventoId, tipoSelecionado, blocos, itens)
      setData(saved)
      setBlocos(saved.blocos)
      setItens(saved.itens)
      setFeedback('Repertório do show salvo!')
      setTimeout(() => setFeedback(null), 3000)
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }

  const handleGerarPdf = () => {
    if (!data) return
    gerarPdfRepertorioEvento({
      ...data,
      tipoRepertorio: tipoSelecionado,
      blocos,
      itens,
      duracaoTotalSegundos: duracaoAtualSeg,
    })
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
    >
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[86vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-bold text-white">
              Repertório do Show: {data?.eventoTitulo || 'Carregando...'}
            </h3>
            <p className="text-xs text-slate-400">
              {data?.eventoData
                ? `Data: ${new Date(data.eventoData + 'T00:00:00').toLocaleDateString('pt-BR')} • `
                : ''}
              Duração contratada na agenda: {formatSegundosExtenso((data?.tempoShowMinutos || 180) * 60)}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">Carregando repertório do evento...</div>
        ) : (
          <>
            {/* Barra de Tipo + Copiar Modelo + PDF */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {isAdmin ? (
                  <>
                    <select
                      value={tipoSelecionado}
                      onChange={(e) => setTipoSelecionado(e.target.value as TipoRepertorio)}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
                    >
                      <option value="A">{TIPO_REPERTORIO_LABEL.A}</option>
                      <option value="B">{TIPO_REPERTORIO_LABEL.B}</option>
                      <option value="C">{TIPO_REPERTORIO_LABEL.C}</option>
                    </select>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      isLoading={saving}
                      leftIcon={<Copy className="w-3.5 h-3.5" />}
                      onClick={handleCopiarModelo}
                    >
                      {itens.length > 0 ? 'Recopiar do modelo' : 'Montar a partir do modelo'}
                    </Button>
                  </>
                ) : (
                  <span className="text-xs font-bold text-teal-300 px-3 py-1.5 rounded-xl bg-teal-500/10 border border-teal-500/30">
                    {data?.tipoRepertorio ? TIPO_REPERTORIO_LABEL[data.tipoRepertorio] : 'Repertório do Show'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  leftIcon={<FileText className="w-3.5 h-3.5" />}
                  onClick={handleGerarPdf}
                >
                  Gerar PDF do Show
                </Button>
                {isAdmin && (
                  <Button
                    variant="primary"
                    size="sm"
                    type="button"
                    isLoading={saving}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                    onClick={handleSalvar}
                  >
                    Salvar Alterações
                  </Button>
                )}
              </div>
            </div>

            {/* Aviso de Comparação de Tempo */}
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                comparacao.status === 'ideal'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              {comparacao.status === 'ideal' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>
                Tempo montado: <strong>{formatSegundosExtenso(duracaoAtualSeg)}</strong> — {comparacao.mensagem}
              </span>
            </div>

            <SetlistEditor
              blocos={blocos}
              itens={itens}
              biblioteca={biblioteca}
              tipoPreferencial={tipoSelecionado}
              isAdmin={isAdmin}
              allowPedidoCliente
              onChange={(nextBlocos, nextItens) => {
                setBlocos(nextBlocos)
                setItens(nextItens)
              }}
            />
          </>
        )}
      </div>
    </div>
  )
}
