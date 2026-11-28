import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { LaneRun } from '../store/types'
import { formatElapsed } from './time'
import { laneMeters } from './lane'
import { swimmerRows, bestPartialsByMeters, isBestRow } from './export'

// La fuente por defecto de jsPDF no dibuja flechas, así que acá la
// comparación va como diferencia con signo ("-0.78s" / "+1.03s") y
// se colorea el texto: verde si fue más rápido, rojo si más lento.
function diffCellText(diffMs: number | null): string {
  if (diffMs === null) return 'sin comparación'
  const diffSec = diffMs / 1000
  if (diffMs < 0) return `${diffSec.toFixed(2)}s`
  if (diffMs > 0) return `+${diffSec.toFixed(2)}s`
  return 'Igual'
}

type Rgb = [number, number, number]
const FASTER_COLOR: Rgb = [0, 140, 60]
const SLOWER_COLOR: Rgb = [200, 40, 30]

function diffCellColor(diffMs: number | null): Rgb | null {
  if (diffMs === null || diffMs === 0) return null
  return diffMs < 0 ? FASTER_COLOR : SLOWER_COLOR
}

export function exportResultsPdf(run: LaneRun[], filename = 'resultados.pdf'): void {
  const doc = new jsPDF()
  const pageHeight = doc.internal.pageSize.getHeight()

  doc.setFontSize(18)
  doc.setTextColor(20)
  doc.text('Resultados — Crono Natación', 14, 18)

  doc.setFontSize(10)
  doc.setTextColor(110)
  const fecha = new Date().toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  doc.text(`Generado el ${fecha}`, 14, 24)

  let cursorY = 32

  run.forEach((lane, i) => {
    const total = lane.sp.length ? lane.sp[lane.sp.length - 1].a : 0

    // Si no entra ni el título del andarivel antes del margen
    // inferior, arrancamos página nueva en vez de cortarlo a la mitad.
    if (cursorY > pageHeight - 35) {
      doc.addPage()
      cursorY = 20
    }

    doc.setFontSize(13)
    doc.setTextColor(20)
    doc.text(`Andarivel ${i + 1} · ${lane.team}`, 14, cursorY)
    doc.setFontSize(10)
    doc.setTextColor(110)
    doc.text(`${laneMeters(lane)} m total · ${formatElapsed(total)}`, 14, cursorY + 5)
    cursorY += 10

    const body: string[][] = []
    // Filas (por posición dentro de `body`) que son el mejor tiempo de
    // su nadador en su distancia — para resaltarlas. La fuente por
    // defecto de jsPDF no dibuja emojis, así que se pinta la fila y se
    // aclara en texto.
    const bestRowIndexes = new Set<number>()
    // Primera fila de cada nadador, para marcar dónde empieza cada uno.
    const swimmerStartRowIndexes = new Set<number>()
    // Color del texto de la columna "Comparación" por fila.
    const diffColorByRow = new Map<number, Rgb>()
    lane.sw.forEach((name, j) => {
      const rows = swimmerRows(lane, j)
      if (rows.length === 0) return
      swimmerStartRowIndexes.add(body.length)
      const best = bestPartialsByMeters(rows)
      rows.forEach((row) => {
        const isBest = isBestRow(row, best)
        if (isBest) bestRowIndexes.add(body.length)
        const diffColor = diffCellColor(row.diffMs)
        if (diffColor) diffColorByRow.set(body.length, diffColor)
        body.push([
          name,
          String(row.index + 1),
          formatElapsed(row.cumulative),
          formatElapsed(row.partial) + (isBest ? ' (mejor tiempo)' : ''),
          `${row.meters} m`,
          diffCellText(row.diffMs),
        ])
      })
    })

    autoTable(doc, {
      startY: cursorY,
      head: [['Nadador', 'N°', 'Acumulado', 'Parcial', 'Metros', 'Comparación']],
      body,
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [20, 20, 20], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { left: 14, right: 14 },
      didParseCell: (data) => {
        // Comparación en verde/rojo (las filas de mejor tiempo ya van
        // en negro sobre amarillo, y ahí se pisa más abajo).
        if (data.section === 'body' && data.column.index === 5) {
          const color = diffColorByRow.get(data.row.index)
          if (color) data.cell.styles.textColor = color
        }
        if (data.section === 'body' && bestRowIndexes.has(data.row.index)) {
          data.cell.styles.fillColor = [255, 230, 0]
          data.cell.styles.textColor = [20, 20, 20]
          data.cell.styles.fontStyle = 'bold'
        }
        if (data.section === 'body' && swimmerStartRowIndexes.has(data.row.index)) {
          // Solo borde superior, grueso y negro; sin bordes laterales.
          ;(data.cell.styles as unknown as { lineWidth: { top: number; right: number; bottom: number; left: number } }).lineWidth = {
            top: 0.75,
            right: 0,
            bottom: 0,
            left: 0,
          }
          data.cell.styles.lineColor = [20, 20, 20]
        }
      },
    })

    // jspdf-autotable deja la posición final de la tabla en
    // doc.lastAutoTable; el cast es defensivo por los tipos.
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    cursorY = (finalY ?? cursorY) + 10
  })

  doc.save(filename)
}