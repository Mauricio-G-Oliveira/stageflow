import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parseDuracaoToSegundos,
  formatSegundosToMMSS,
  calcularDuracaoPrincipalSegundos,
  compararTempoShow,
  hasDuplicateMusica,
  filtrarBiblioteca,
  ordenarBibliotecaParaModelo,
  copiarModeloParaListaIndependente,
} from './repertorioAbcUtils.ts'
import type { Musica, RepertorioModelo } from '../types/repertorio.ts'

const sampleMusicas: Musica[] = [
  {
    id: 'm1',
    titulo: 'Sweet Child O Mine',
    artista: 'Guns N Roses',
    tom: 'D',
    genero: 'Rock',
    duracao: '05:55',
    duracaoSegundos: 355,
    tipos: ['A', 'B', 'C'],
    statusPreparo: 'PRONTA',
    ativa: true,
    createdAt: '2026-01-01',
  },
  {
    id: 'm2',
    titulo: 'Take on Me',
    artista: 'A-ha',
    tom: 'A',
    genero: '80s',
    duracao: '03:45',
    duracaoSegundos: 225,
    tipos: ['B', 'C'],
    statusPreparo: 'ENSAIANDO',
    ativa: true,
    createdAt: '2026-01-01',
  },
  {
    id: 'm3',
    titulo: 'Nova Sugestão',
    artista: 'Banda X',
    tom: 'G',
    genero: 'Rock',
    duracao: '03:00',
    duracaoSegundos: 180,
    tipos: [],
    statusPreparo: 'SUGESTAO',
    ativa: true,
    createdAt: '2026-01-01',
  },
]

test('etiquetas múltiplas A, B e C e filtro sem etiqueta', () => {
  assert.equal(filtrarBiblioteca(sampleMusicas, { tipo: 'A' }).length, 1)
  assert.equal(filtrarBiblioteca(sampleMusicas, { tipo: 'B' }).length, 2)
  assert.equal(filtrarBiblioteca(sampleMusicas, { tipo: 'C' }).length, 2)
  assert.equal(filtrarBiblioteca(sampleMusicas, { tipo: 'SEM_ETIQUETA' }).length, 1)
})

test('soma de tempos exclui músicas reserva/bis e compara com tempo do show', () => {
  assert.equal(parseDuracaoToSegundos('04:15'), 255)
  assert.equal(formatSegundosToMMSS(255), '04:15')

  const total = calcularDuracaoPrincipalSegundos([
    { duracaoSegundos: 300, isReserva: false },
    { duracaoSegundos: 240, isReserva: false },
    { duracaoSegundos: 600, isReserva: true },
  ])
  assert.equal(total, 540)

  assert.equal(compararTempoShow(540, 120).status, 'abaixo')
  assert.equal(compararTempoShow(7200, 120).status, 'ideal')
  assert.equal(compararTempoShow(9600, 120).status, 'acima')
})

test('proibição de música duplicada na mesma lista', () => {
  assert.equal(hasDuplicateMusica([{ musicaId: 'm1' }], 'm1'), true)
  assert.equal(hasDuplicateMusica([{ musicaId: 'm1' }], 'm2'), false)
})

test('ordenação de modelo coloca músicas com etiqueta do tipo primeiro', () => {
  const ordered = ordenarBibliotecaParaModelo(sampleMusicas, 'A')
  assert.equal(ordered[0].id, 'm1')
})

test('cópia do modelo para evento cria lista independente sem alterar modelo original', () => {
  const modelo: RepertorioModelo = {
    id: 'mod-a',
    tipo: 'A',
    nome: 'Modelo A',
    blocos: [{ id: 'b1', nome: 'Bloco 1', ordem: 0 }],
    itens: [
      {
        id: 'i1',
        blocoId: 'b1',
        musicaId: 'm1',
        ordem: 0,
        isReserva: false,
        isPedidoCliente: false,
        titulo: 'Sweet Child O Mine',
        artista: 'Guns N Roses',
        tom: 'D',
        duracao: '05:55',
        duracaoSegundos: 355,
        statusPreparo: 'PRONTA',
        tipos: ['A', 'B', 'C'],
      },
    ],
    duracaoTotalSegundos: 355,
  }

  const copia = copiarModeloParaListaIndependente(modelo)
  copia.itens.pop()
  copia.blocos[0].nome = 'Bloco Editado no Evento'

  assert.equal(modelo.itens.length, 1)
  assert.equal(modelo.blocos[0].nome, 'Bloco 1')
})
