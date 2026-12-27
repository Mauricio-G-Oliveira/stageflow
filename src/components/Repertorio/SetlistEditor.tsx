import { useState } from 'react'
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Play,
  Star,
  Bookmark,
  Clock,
  Search,
  Pencil,
  Check,
  X,
} from 'lucide-react'
import type {
  Musica,
  RepertorioBloco,
  RepertorioItem,
  TipoRepertorio,
} from '../../types/repertorio'
import {
  calcularDuracaoPrincipalSegundos,
  formatSegundosExtenso,
  formatSegundosToMMSS,
  hasDuplicateMusica,
  ordenarBibliotecaParaModelo,
} from '../../utils/repertorioAbcUtils'
import { Button } from '../Button/Button'

interface SetlistEditorProps {
  blocos: RepertorioBloco[]
  itens: RepertorioItem[]
  biblioteca: Musica[]
  tipoPreferencial?: TipoRepertorio | null
  isAdmin: boolean
  allowPedidoCliente?: boolean
  onChange: (blocos: RepertorioBloco[], itens: RepertorioItem[]) => void
}

export function SetlistEditor({
  blocos,
  itens,
  biblioteca,
  tipoPreferencial,
  isAdmin,
  allowPedidoCliente = false,
  onChange,
}: SetlistEditorProps) {
  const [newBlocoNome, setNewBlocoNome] = useState('')
  const [editingBlocoId, setEditingBlocoId] = useState<string | null>(null)
  const [editingBlocoNome, setEditingBlocoNome] = useState('')
  const [pickerBlocoId, setPickerBlocoId] = useState<string | null>(null)
  const [pickerSearch, setPickerSearch] = useState('')
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null)

  const mainItems = itens.filter((i) => !i.isReserva)
  const reservaItems = itens.filter((i) => i.isReserva)
  const duracaoTotalSeg = calcularDuracaoPrincipalSegundos(itens)

  const sortedBiblioteca = tipoPreferencial
    ? ordenarBibliotecaParaModelo(biblioteca, tipoPreferencial)
    : [...biblioteca].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))

  const filteredPickerSongs = sortedBiblioteca.filter((m) => {
    const q = pickerSearch.trim().toLowerCase()
    if (!q) return true
    return m.titulo.toLowerCase().includes(q) || (m.artista || '').toLowerCase().includes(q)
  })

  const handleAddBloco = () => {
    const nome = newBlocoNome.trim() || `Bloco ${blocos.length + 1}`
    const novo: RepertorioBloco = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome,
      ordem: blocos.length,
    }
    onChange([...blocos, novo], itens)
    setNewBlocoNome('')
  }

  const handleRenameBloco = (blocoId: string) => {
    const nome = editingBlocoNome.trim()
    if (!nome) return
    onChange(
      blocos.map((b) => (b.id === blocoId ? { ...b, nome } : b)),
      itens
    )
    setEditingBlocoId(null)
  }

  const handleDeleteBloco = (blocoId: string) => {
    if (!window.confirm('Excluir este bloco e remover suas músicas desta lista?')) return
    onChange(
      blocos.filter((b) => b.id !== blocoId),
      itens.filter((i) => i.blocoId !== blocoId)
    )
  }

  const handleAddSong = (musica: Musica, blocoId: string | null, asReserva = false) => {
    if (hasDuplicateMusica(itens, musica.id)) {
      alert('Esta música já está neste repertório.')
      return
    }
    const novoItem: RepertorioItem = {
      id: `itm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      blocoId,
      musicaId: musica.id,
      ordem: itens.length,
      isReserva: asReserva,
      isPedidoCliente: false,
      titulo: musica.titulo,
      artista: musica.artista,
      tom: musica.tom,
      duracao: musica.duracao || formatSegundosToMMSS(musica.duracaoSegundos),
      duracaoSegundos: musica.duracaoSegundos || 0,
      linkYoutube: musica.linkYoutube,
      statusPreparo: musica.statusPreparo,
      tipos: musica.tipos || [],
    }
    onChange(blocos, [...itens, novoItem])
  }

  const handleRemoveItem = (itemId: string) => {
    onChange(
      blocos,
      itens.filter((i) => i.id !== itemId)
    )
  }

  const handleToggleReserva = (itemId: string) => {
    onChange(
      blocos,
      itens.map((i) => (i.id === itemId ? { ...i, isReserva: !i.isReserva } : i))
    )
  }

  const handleTogglePedidoCliente = (itemId: string) => {
    onChange(
      blocos,
      itens.map((i) => (i.id === itemId ? { ...i, isPedidoCliente: !i.isPedidoCliente } : i))
    )
  }

  const handleMoveToBloco = (itemId: string, targetBlocoId: string) => {
    onChange(
      blocos,
      itens.map((i) => (i.id === itemId ? { ...i, blocoId: targetBlocoId, isReserva: false } : i))
    )
  }

  const handleMoveStep = (itemId: string, direction: -1 | 1) => {
    const target = itens.find((i) => i.id === itemId)
    if (!target) return
    const group = itens.filter((i) => i.isReserva === target.isReserva && i.blocoId === target.blocoId)
    const idxInGroup = group.findIndex((i) => i.id === itemId)
    const swapIdx = idxInGroup + direction
    if (swapIdx < 0 || swapIdx >= group.length) return

    const swapTarget = group[swapIdx]
    const next = [...itens]
    const a = next.findIndex((i) => i.id === target.id)
    const b = next.findIndex((i) => i.id === swapTarget.id)
    ;[next[a], next[b]] = [next[b], next[a]]
    onChange(blocos, next)
  }

  const handleDropOnItem = (targetItemId: string) => {
    if (!draggedItemId || draggedItemId === targetItemId) return
    const next = [...itens]
    const fromIdx = next.findIndex((i) => i.id === draggedItemId)
    const toIdx = next.findIndex((i) => i.id === targetItemId)
    if (fromIdx === -1 || toIdx === -1) return
    const [moved] = next.splice(fromIdx, 1)
    moved.blocoId = next[toIdx >= fromIdx ? toIdx - 1 : toIdx]?.blocoId ?? moved.blocoId
    moved.isReserva = next[toIdx >= fromIdx ? toIdx - 1 : toIdx]?.isReserva ?? moved.isReserva
    next.splice(toIdx, 0, moved)
    setDraggedItemId(null)
    onChange(blocos, next)
  }

  return (
    <div className="space-y-4">
      {/* Resumo de Tempo */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Clock className="w-4 h-4 text-teal-400" />
            Tempo do show: <strong className="text-white">{formatSegundosExtenso(duracaoTotalSeg)}</strong>
          </span>
          <span className="text-slate-400">
            <strong className="text-white">{mainItems.length}</strong> música(s) nos blocos
          </span>
          <span className="text-amber-300">
            <strong className="text-amber-200">{reservaItems.length}</strong> reserva/bis
          </span>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newBlocoNome}
              onChange={(e) => setNewBlocoNome(e.target.value)}
              placeholder={`Novo bloco (ex: Bloco ${blocos.length + 1})`}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#0e6f5c]"
            />
            <Button variant="outline" size="sm" type="button" onClick={handleAddBloco} leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Bloco
            </Button>
          </div>
        )}
      </div>

      {/* Blocos Principais */}
      {blocos.map((bloco) => {
        const blockItems = mainItems.filter((i) => i.blocoId === bloco.id)
        const blockDur = blockItems.reduce((acc, i) => acc + (i.duracaoSegundos || 0), 0)

        return (
          <div key={bloco.id} className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {editingBlocoId === bloco.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editingBlocoNome}
                      onChange={(e) => setEditingBlocoNome(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameBloco(bloco.id)}
                      className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBlocoId(null)}
                      className="p-1 text-slate-400 hover:bg-slate-800 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <h4 className="text-sm font-bold text-teal-300">{bloco.nome}</h4>
                    <span className="text-[11px] text-slate-400">
                      • {blockItems.length} música(s) • {formatSegundosExtenso(blockDur)}
                    </span>
                  </>
                )}
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPickerBlocoId(pickerBlocoId === bloco.id ? null : bloco.id)
                      setPickerSearch('')
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0e6f5c]/20 border border-[#0e6f5c]/40 text-teal-300 hover:bg-[#0e6f5c]/30 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Música
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBlocoId(bloco.id)
                      setEditingBlocoNome(bloco.nome)
                    }}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                    title="Renomear bloco"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {blocos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteBloco(bloco.id)}
                      className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-red-500/10"
                      title="Excluir bloco"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Picker inline para adicionar músicas da biblioteca neste bloco */}
            {isAdmin && pickerBlocoId === bloco.id && (
              <div className="p-3 bg-slate-950 border-b border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Buscar música da biblioteca (as com etiqueta deste tipo vêm primeiro)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerBlocoId(null)}
                    className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white"
                  >
                    Fechar
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-slate-900/60">
                  {filteredPickerSongs.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500 text-center">Nenhuma música encontrada na biblioteca.</p>
                  ) : (
                    filteredPickerSongs.map((m) => {
                      const alreadyAdded = hasDuplicateMusica(itens, m.id)
                      const matchesPref = tipoPreferencial ? (m.tipos || []).includes(tipoPreferencial) : false
                      return (
                        <div key={m.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-white truncate">{m.titulo}</span>
                              {matchesPref && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30 font-bold">
                                  Tipo {tipoPreferencial}
                                </span>
                              )}
                              {m.tom && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                                  {m.tom}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {m.artista || '-'} • {formatSegundosToMMSS(m.duracaoSegundos)}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() => handleAddSong(m, bloco.id, false)}
                            className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                              alreadyAdded
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-[#0e6f5c] hover:bg-[#128a73] text-white'
                            }`}
                          >
                            {alreadyAdded ? 'Já na lista' : '+ Adicionar'}
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}

            {/* Lista de Músicas do Bloco */}
            <div className="divide-y divide-slate-800/60">
              {blockItems.length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  Bloco vazio.{isAdmin ? ' Clique em "+ Adicionar Música" acima.' : ''}
                </p>
              ) : (
                blockItems.map((it, idx) => (
                  <div
                    key={it.id}
                    draggable={isAdmin}
                    onDragStart={() => setDraggedItemId(it.id)}
                    onDragOver={(e) => {
                      if (isAdmin) e.preventDefault()
                    }}
                    onDrop={() => isAdmin && handleDropOnItem(it.id)}
                    className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {isAdmin && <GripVertical className="w-4 h-4 text-slate-600 shrink-0 cursor-grab hidden sm:block" />}
                      <span className="w-5 text-xs font-bold text-slate-500 shrink-0">{idx + 1}.</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-white truncate">{it.titulo}</span>
                          {it.tom && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-teal-300 border border-slate-700">
                              Tom: {it.tom}
                            </span>
                          )}
                          {it.isPedidoCliente && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              Pedido do Cliente
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 block">
                          {it.artista || '-'} • {formatSegundosToMMSS(it.duracaoSegundos)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {it.linkYoutube && (
                        <a
                          href={it.linkYoutube}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 hover:bg-red-500/20 text-[11px] font-semibold"
                          title="Abrir referência no YouTube"
                        >
                          <Play className="w-3 h-3" />
                          YouTube
                        </a>
                      )}

                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMoveStep(it.id, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                            title="Subir"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveStep(it.id, 1)}
                            disabled={idx === blockItems.length - 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                            title="Descer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>

                          {blocos.length > 1 && (
                            <select
                              value={it.blocoId || ''}
                              onChange={(e) => handleMoveToBloco(it.id, e.target.value)}
                              className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-300"
                              title="Mover para outro bloco"
                            >
                              {blocos.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.nome}
                                </option>
                              ))}
                            </select>
                          )}

                          {allowPedidoCliente && (
                            <button
                              type="button"
                              onClick={() => handleTogglePedidoCliente(it.id)}
                              className={`p-1.5 rounded-lg border text-[11px] ${
                                it.isPedidoCliente
                                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-amber-300'
                              }`}
                              title="Marcar como Pedido do Cliente"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleReserva(it.id)}
                            className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-amber-300"
                            title="Mover para Reserva / Bis"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10"
                            title="Remover do repertório"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )
      })}

      {/* Seção Separada: Reserva / Bis */}
      <div className="rounded-2xl bg-slate-900/90 border border-amber-500/30 overflow-hidden">
        <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-amber-400" />
            <h4 className="text-sm font-bold text-amber-300">Reserva / Bis ({reservaItems.length})</h4>
          </div>
          <span className="text-[11px] text-amber-200/70">Separadas da contagem principal do show</span>
        </div>

        <div className="divide-y divide-slate-800/60">
          {reservaItems.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 text-center">
              Nenhuma música marcada como Reserva / Bis.
            </p>
          ) : (
            reservaItems.map((it, idx) => (
              <div key={it.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-white">
                    R{idx + 1}. {it.titulo}
                  </span>
                  {it.tom && <span className="ml-2 text-teal-300 font-bold">({it.tom})</span>}
                  <span className="text-slate-400 block text-[11px]">
                    {it.artista || '-'} • {formatSegundosToMMSS(it.duracaoSegundos)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {it.linkYoutube && (
                    <a
                      href={it.linkYoutube}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-[11px] font-semibold"
                    >
                      <Play className="w-3 h-3" />
                      YouTube
                    </a>
                  )}
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleReserva(it.id)}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-[11px] font-semibold"
                      >
                        Voltar p/ Bloco
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(it.id)}
                        className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
