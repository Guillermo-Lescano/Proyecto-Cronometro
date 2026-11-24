import type { LaneRun } from '../store/types'

// Metros totales del andarivel: la suma de los metros de sus parciales.
export function laneMeters(lane: LaneRun): number {
  return lane.sp.reduce((sum, s) => sum + s.m, 0)
}

// Acumulado del parcial anterior de ESE andarivel (0 si es el primero).
export function prevAccumulated(lane: LaneRun, k: number): number {
  return k > 0 ? lane.sp[k - 1].a : 0
}

// Tiempo del parcial k: su acumulado menos el del parcial anterior
// del mismo andarivel.
export function partialAt(lane: LaneRun, k: number): number {
  return lane.sp[k].a - prevAccumulated(lane, k)
}