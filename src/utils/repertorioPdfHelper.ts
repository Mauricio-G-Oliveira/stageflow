import type { EventoRepertorio } from '../types/repertorio'
import {
  TIPO_REPERTORIO_LABEL,
  formatSegundosExtenso,
  formatSegundosToMMSS,
} from './repertorioAbcUtils'
import { formatarDataParaNomeArquivo, sanitizarNomeArquivo } from './printHelper'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function gerarPdfRepertorioEvento(rep: EventoRepertorio): void {
  const dataFmt = rep.eventoData
    ? new Date(rep.eventoData + 'T00:00:00').toLocaleDateString('pt-BR')
    : ''
  const tipoLabel = rep.tipoRepertorio ? TIPO_REPERTORIO_LABEL[rep.tipoRepertorio] : 'Personalizado'
  const fileTitle = sanitizarNomeArquivo(
    `Repertorio-${rep.eventoTitulo || 'Show'}-${formatarDataParaNomeArquivo(rep.eventoData)}`
  )

  const mainItems = rep.itens.filter((i) => !i.isReserva)
  const reservaItems = rep.itens.filter((i) => i.isReserva)

  const blocksHtml = rep.blocos
    .map((bloco) => {
      const itemsInBlock = mainItems.filter((i) => i.blocoId === bloco.id)
      const blockDur = itemsInBlock.reduce((acc, i) => acc + (i.duracaoSegundos || 0), 0)
      if (itemsInBlock.length === 0) return ''
      return `
        <div class="block">
          <div class="block-header">
            <span>${escapeHtml(bloco.nome)}</span>
            <span class="block-meta">${itemsInBlock.length} música(s) • ${formatSegundosExtenso(blockDur)}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width:36px;">#</th>
                <th>Música</th>
                <th>Artista</th>
                <th style="width:65px;">Tom</th>
                <th style="width:65px;">Duração</th>
              </tr>
            </thead>
            <tbody>
              ${itemsInBlock
                .map(
                  (it, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td>
                    <strong>${escapeHtml(it.titulo)}</strong>
                    ${it.isPedidoCliente ? '<span class="badge">Pedido do Cliente</span>' : ''}
                  </td>
                  <td>${escapeHtml(it.artista || '-')}</td>
                  <td><strong>${escapeHtml(it.tom || '-')}</strong></td>
                  <td>${formatSegundosToMMSS(it.duracaoSegundos)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
    })
    .join('')

  const reservaHtml =
    reservaItems.length > 0
      ? `
        <div class="block reserva">
          <div class="block-header">
            <span>Reserva / Bis</span>
            <span class="block-meta">${reservaItems.length} música(s)</span>
          </div>
          <table>
            <tbody>
              ${reservaItems
                .map(
                  (it, idx) => `
                <tr>
                  <td style="width:36px;">R${idx + 1}</td>
                  <td><strong>${escapeHtml(it.titulo)}</strong></td>
                  <td>${escapeHtml(it.artista || '-')}</td>
                  <td style="width:65px;"><strong>${escapeHtml(it.tom || '-')}</strong></td>
                  <td style="width:65px;">${formatSegundosToMMSS(it.duracaoSegundos)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
      : ''

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(fileTitle)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 24px; }
    .header { border-bottom: 2px solid #0e6f5c; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 20px; font-weight: 800; margin: 0; }
    .sub { font-size: 12px; color: #475569; margin-top: 4px; }
    .meta { text-align: right; font-size: 12px; color: #334155; }
    .block { margin-bottom: 16px; break-inside: avoid; }
    .block-header { background: #0e6f5c; color: #fff; padding: 6px 10px; font-size: 13px; font-weight: 700; display: flex; justify-content: space-between; border-radius: 6px 6px 0 0; }
    .block.reserva .block-header { background: #b45309; }
    .block-meta { font-weight: 500; font-size: 11px; opacity: 0.9; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
    .badge { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 10px; font-weight: 700; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">Repertório: ${escapeHtml(rep.eventoTitulo)}</h1>
      <div class="sub">${escapeHtml(tipoLabel)}${dataFmt ? ` • Data: ${escapeHtml(dataFmt)}` : ''}</div>
    </div>
    <div class="meta">
      <div><strong>${mainItems.length}</strong> música(s) no show</div>
      <div>Duração total: <strong>${formatSegundosExtenso(rep.duracaoTotalSegundos)}</strong></div>
    </div>
  </div>
  ${blocksHtml || '<p>Nenhuma música adicionada aos blocos.</p>'}
  ${reservaHtml}
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`

  const win = window.open('', '_blank', 'width=900,height=700')
  if (!win) {
    alert('Permita pop-ups para gerar o PDF do repertório.')
    return
  }
  win.document.open()
  win.document.write(html)
  win.document.close()
}
