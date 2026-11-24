import type { ClockState, LaneRun, RunState, Split, TimerConfig } from './types'

// Lógica pura del cronómetro (sin React, sin localStorage): recibe el
// estado y devuelve el estado nuevo. useTimerStore solo la conecta
// con useState y con la persistencia.

// Tiempo transcurrido del cronómetro global, siempre a partir de
// performance.now(). Nunca se suma por setInterval.
export function clockElapsedMs(clock: ClockState, nowPerf: number = performance.now()): number {
  return clock.running ? clock.acc + nowPerf - clock.t0 : clock.acc
}

// Arma una carrera nueva a partir de la configuración. Los nadadores
// con el nombre en blanco se descartan: un andarivel sin ningún
// nombre cargado queda "sin nadadores" y sus botones de vuelta
// quedan deshabilitados.
export function buildRun(config: TimerConfig): RunState {
  return {
    clock: { running: false, acc: 0, t0: 0, e0: 0 },
    lanes: config.cfg.map((c, i) => ({
      team: c.team.trim() || `Andarivel ${i + 1}`,
      sw: c.sw.map((s) => s.trim()).filter((s) => s.length > 0),
      stintM: c.stintM > 0 ? c.stintM : 0,
      cur: 0,
      stint: 0,
      sp: [],
    })),
  }
}

// Si se recarga la página con el cronómetro corriendo, performance.now()
// arranca de nuevo desde 0. Reconstruimos t0 con e0 (el Date.now() que
// se guardó junto a t0) para no perder el tiempo transcurrido.
export function rehydrateRun(run: RunState | null, nowPerf: number, nowEpoch: number): RunState | null {
  if (!run || !run.clock.running) return run
  return { ...run, clock: { ...run.clock, t0: nowPerf - (nowEpoch - run.clock.e0) } }
}

export function toggleClock(run: RunState, nowPerf: number, nowEpoch: number): RunState {
  const c = run.clock
  if (c.running) {
    return { ...run, clock: { ...c, acc: clockElapsedMs(c, nowPerf), running: false } }
  }
  return { ...run, clock: { ...c, t0: nowPerf, e0: nowEpoch, running: true } }
}

function splitOneLane(lane: LaneRun, a: number, meters: number): LaneRun {
  if (lane.sw.length === 0) return lane
  const split: Split = { a, m: meters, s: lane.cur, stintBefore: lane.stint }
  let cur = lane.cur
  let stint = lane.stint + meters
  // Cuando los metros de la tirada alcanzan el objetivo, pasa el turno
  // (cíclico). Si se pasa (ej. 25 m acumulados + una vuelta de 50 con
  // tirada de 50), el sobrante no se arrastra al próximo nadador.
  if (lane.stintM > 0 && stint >= lane.stintM) {
    cur = (lane.cur + 1) % lane.sw.length
    stint = 0
  }
  return { ...lane, sp: [...lane.sp, split], cur, stint }
}

// Registra un parcial de `meters` metros en el andarivel. Solo funciona
// con el cronómetro corriendo. `nowPerf` se captura en el momento del
// toque (no cuando React procesa el cambio) para no perder precisión.
export function applySplit(run: RunState, laneIndex: number, meters: number, nowPerf: number): RunState {
  if (!run.clock.running) return run
  const a = clockElapsedMs(run.clock, nowPerf)
  return { ...run, lanes: run.lanes.map((lane, i) => (i === laneIndex ? splitOneLane(lane, a, meters) : lane)) }
}

// Quita el último parcial del andarivel y restaura el nadador y los
// metros de tirada que había antes de ese parcial.
export function applyUndo(run: RunState, laneIndex: number): RunState {
  return {
    ...run,
    lanes: run.lanes.map((lane, i) => {
      if (i !== laneIndex || lane.sp.length === 0) return lane
      const last = lane.sp[lane.sp.length - 1]
      return { ...lane, sp: lane.sp.slice(0, -1), cur: last.s, stint: last.stintBefore }
    }),
  }
}

// Cambio manual: pasa al siguiente nadador, que arranca su tirada de cero.
export function applyNextSwimmer(run: RunState, laneIndex: number): RunState {
  return {
    ...run,
    lanes: run.lanes.map((lane, i) => {
      if (i !== laneIndex || lane.sw.length < 2) return lane
      return { ...lane, cur: (lane.cur + 1) % lane.sw.length, stint: 0 }
    }),
  }
}

// Cronómetro en cero y sin parciales, conservando equipos y nadadores.
export function applyResetAll(run: RunState): RunState {
  return {
    clock: { running: false, acc: 0, t0: 0, e0: 0 },
    lanes: run.lanes.map((lane) => ({ ...lane, cur: 0, stint: 0, sp: [] })),
  }
}