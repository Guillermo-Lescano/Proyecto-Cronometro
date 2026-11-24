// Tipos de dominio, sin nada de UI ni de persistencia mezclado acá.

// Distancias de los dos botones de la pantalla de cronómetro.
export const LAP_METERS = 50 // "+1 Vuelta"
export const HALF_LAP_METERS = 25 // "½ Vuelta"

export interface LaneConfig {
  team: string
  stintM: number // metros por tirada: al alcanzarlos pasa el turno al siguiente nadador (0 = cambio manual)
  sw: string[] // nombres de los nadadores, en orden de turno
}

export interface TimerConfig {
  sessionMinutes: number // duración total de la sesión, solo informativa
  cfg: LaneConfig[] // 1 a 10 andariveles
}

export interface Split {
  a: number // acumulado del cronómetro global al tocar el botón (ms)
  m: number // metros de este parcial (25 o 50)
  s: number // índice del nadador que estaba nadando
  stintBefore: number // metros de tirada de ese nadador ANTES de este parcial (para poder deshacer)
}

export interface LaneRun {
  team: string
  sw: string[]
  stintM: number
  cur: number // índice del nadador actual
  stint: number // metros que lleva el nadador actual en su tirada
  sp: Split[]
}

// Un único cronómetro para toda la carrera. Todos los parciales de
// todos los andariveles se calculan contra este tiempo.
export interface ClockState {
  running: boolean
  acc: number // tiempo acumulado en ms mientras está pausado
  t0: number // performance.now() al último "iniciar"
  e0: number // Date.now() equivalente a t0, para reconstruir tras recargar
}

export interface RunState {
  clock: ClockState
  lanes: LaneRun[]
}

export const DEFAULT_CONFIG: TimerConfig = {
  sessionMinutes: 40,
  cfg: [
    { team: '', stintM: 50, sw: ['', ''] },
    { team: '', stintM: 50, sw: ['', ''] },
  ],
}