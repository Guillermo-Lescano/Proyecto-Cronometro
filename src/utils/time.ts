// Formato mm:ss.cc (centésimas), con ceros a la izquierda. Se usa en
// listas, resultados, texto copiable y PDF. Nunca recibe ms negativos.
export function formatElapsed(ms: number): string {
  const centis = Math.floor(Math.max(0, ms) / 10)
  const mm = Math.floor(centis / 6000)
  const ss = Math.floor(centis / 100) % 60
  const cc = centis % 100
  const p2 = (n: number) => String(n).padStart(2, '0')
  return `${p2(mm)}:${p2(ss)}.${p2(cc)}`
}

// Formato m:ss.cc para el cronómetro grande: los minutos van sin
// cero a la izquierda (ej. 7:05.32, 12:34.56).
export function formatClock(ms: number): string {
  const centis = Math.floor(Math.max(0, ms) / 10)
  const m = Math.floor(centis / 6000)
  const ss = Math.floor(centis / 100) % 60
  const cc = centis % 100
  const p2 = (n: number) => String(n).padStart(2, '0')
  return `${m}:${p2(ss)}.${p2(cc)}`
}