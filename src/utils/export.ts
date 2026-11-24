import type { LaneRun } from '../store/types'
import { formatElapsed } from './time'
import { laneMeters, partialAt } from './lane'

// Un parcial de un nadador puntual: su tiempo (no el acumulado), los
// metros de ese parcial y la diferencia contra SU parcial anterior
// DE LA MISMA DISTANCIA (25 con 25, 50 con 50). Si no hay uno previo
// de esa distancia, diffMs es null ("sin comparación").
export interface SwimmerSplitRow {
  index: number // posición de este parcial dentro de lane.sp
  cumulative: number // acumulado del cronómetro global en ese momento
  partial: number // tiempo de este parcial
  meters: number // 25 o 50
  diffMs: number | null
}

// Todos los parciales de un nadador (swimmerIndex = su posición en
// lane.sw), en el orden en que ocurrieron.
export function swimmerRows(lane: LaneRun, swimmerIndex: number): SwimmerSplitRow[] {
  const lastPartialByMeters = new Map<number, number>()
  const rows: SwimmerSplitRow[] = []
  lane.sp.forEach((split, k) => {
    if (split.s !== swimmerIndex) return
    const partial = partialAt(lane, k)
    const prev = lastPartialByMeters.get(split.m)
    rows.push({
      index: k,
      cumulative: split.a,
      partial,
      meters: split.m,
      diffMs: prev === undefined ? null : partial - prev,
    })
    lastPartialByMeters.set(split.m, partial)
  })
  return rows
}

// Mejor tiempo de un nadador POR DISTANCIA: el parcial más rápido de
// sus 50 m y, aparte, el de sus 25 m. Solo cuenta si hizo al menos
// dos parciales de esa distancia (con uno solo no hay contra qué
// compararlo).
export function bestPartialsByMeters(rows: SwimmerSplitRow[]): Map<number, number> {
  const count = new Map<number, number>()
  const best = new Map<number, number>()
  rows.forEach((r) => {
    count.set(r.meters, (count.get(r.meters) ?? 0) + 1)
    const current = best.get(r.meters)
    if (current === undefined || r.partial < current) best.set(r.meters, r.partial)
  })
  count.forEach((n, meters) => {
    if (n < 2) best.delete(meters)
  })
  return best
}

export function isBestRow(row: SwimmerSplitRow, best: Map<number, number>): boolean {
  return best.get(row.meters) === row.partial
}

// Mismas diferencias que swimmerRows, pero indexadas por la posición
// del parcial dentro de lane.sp — para recorrer lane.sp en su orden
// original (como hace buildCsv).
function diffsBySplitIndex(lane: LaneRun): Map<number, number | null> {
  const map = new Map<number, number | null>()
  lane.sw.forEach((_, j) => {
    swimmerRows(lane, j).forEach((row) => map.set(row.index, row.diffMs))
  })
  return map
}

// Qué posiciones de lane.sp son el mejor tiempo de su nadador (en su
// distancia), indexadas por split para recorrer lane.sp en orden.
function bestSplitIndexes(lane: LaneRun): Set<number> {
  const result = new Set<number>()
  lane.sw.forEach((_, j) => {
    const rows = swimmerRows(lane, j)
    const best = bestPartialsByMeters(rows)
    rows.forEach((row) => {
      if (isBestRow(row, best)) result.add(row.index)
    })
  })
  return result
}

// Ancho fijo para la palabra ("Mejoró"/"Empeoró"/"Igual"): "Empeoró"
// (7 letras) es la más larga, así que rellenamos a 8 para que el
// número que sigue arranque siempre en la misma columna EN FUENTE
// MONOESPACIADA (ver el ``` de laneToText).
const DIFF_WORD_WIDTH = 8

function diffText(diffMs: number | null): string {
  if (diffMs === null) return '  · sin comparación'
  const diffSec = diffMs / 1000
  if (diffMs < 0) return `  ↓ ${'Mejoró'.padEnd(DIFF_WORD_WIDTH)}${diffSec.toFixed(2)}s`
  if (diffMs > 0) return `  ↑ ${'Empeoró'.padEnd(DIFF_WORD_WIDTH)}+${diffSec.toFixed(2)}s`
  return `  → ${'Igual'.padEnd(DIFF_WORD_WIDTH)}`
}

// Texto plano para WhatsApp, en bloque ``` (fuente monoespaciada) para
// que las columnas alineen. Cada línea: n° de parcial, nadador,
// acumulado, tiempo del parcial, metros del parcial, * si es su mejor
// tiempo en esa distancia, y la comparación contra su parcial anterior
// de la misma distancia. Con `withTeamHeader` en true ("Copiar todo"),
// cada bloque arranca con "Equipo - Nombre".
//
// El n° de parcial se rellena a un ancho fijo (el de la cantidad
// total de parciales del andarivel): sin eso, al pasar de 9 a 10 toda
// la línea se corría un carácter. Y la mejor marca es un asterisco y
// no un emoji, porque un emoji no mide siempre lo mismo que un
// espacio en fuente monoespaciada.
export function laneToText(lane: LaneRun, withTeamHeader: boolean): string {
  const lines: string[] = []
  const indexWidth = String(lane.sp.length).length
  lane.sw.forEach((name, j) => {
    const rows = swimmerRows(lane, j)
    if (rows.length === 0) return
    const best = bestPartialsByMeters(rows)
    lines.push(withTeamHeader ? `${lane.team} - ${name}` : name)
    rows.forEach((row) => {
      const star = isBestRow(row, best) ? '*' : ' '
      const idx = String(row.index + 1).padStart(indexWidth, ' ')
      lines.push(
        `${idx}      ${name} - ${formatElapsed(row.cumulative)}      ${formatElapsed(row.partial)} ${row.meters}m${star}${diffText(row.diffMs)}`,
      )
    })
    lines.push('')
  })
  lines.push(`Total: ${laneMeters(lane)} m`)
  lines.push('* mejor tiempo en su distancia')
  const body = lines.join('\n').trim()
  return `\`\`\`\n${body}\n\`\`\``
}

export async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Fallback para navegadores sin permiso de portapapeles (o sin
    // HTTPS): un textarea invisible + document.execCommand.
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    textarea.remove()
  }
}

const csvQuote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`

// CSV con ; como separador, para que Excel en español lo abra ya
// separado en columnas. "metros_parcial" son los metros de ese
// parcial (25 o 50) y "metros_acumulados" los del andarivel hasta ahí.
// "diferencia_vs_anterior" va en segundos con signo, y queda vacía si
// no hay un parcial previo de la misma distancia del mismo nadador.
// "mejor_marca" dice "sí" en el mejor tiempo de cada nadador por distancia.
export function buildCsv(run: LaneRun[]): string {
  const header = [
    'andarivel',
    'equipo',
    'nadador',
    'n° parcial',
    'acumulado',
    'parcial',
    'metros_parcial',
    'metros_acumulados',
    'diferencia_vs_anterior',
    'mejor_marca',
  ]
    .map(csvQuote)
    .join(';')
  const rows = [header]
  run.forEach((lane, i) => {
    const diffs = diffsBySplitIndex(lane)
    const best = bestSplitIndexes(lane)
    let metersSoFar = 0
    lane.sp.forEach((split, k) => {
      metersSoFar += split.m
      const diffMs = diffs.get(k) ?? null
      const diffSeconds = diffMs === null ? '' : (diffMs / 1000).toFixed(2)
      rows.push(
        [
          i + 1,
          csvQuote(lane.team),
          csvQuote(lane.sw[split.s] ?? ''),
          k + 1,
          formatElapsed(split.a),
          formatElapsed(partialAt(lane, k)),
          split.m,
          metersSoFar,
          diffSeconds,
          best.has(k) ? 'sí' : '',
        ].join(';'),
      )
    })
  })
  return rows.join('\r\n')
}

// BOM UTF-8 (\ufeff) al principio, para que Excel detecte bien la
// codificación y no rompa las tildes.
export function downloadCsv(run: LaneRun[], filename = 'parciales.csv'): void {
  const csv = buildCsv(run)
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(link.href)
}