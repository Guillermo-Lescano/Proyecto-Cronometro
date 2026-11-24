import { useCallback, useEffect, useState } from 'react'
import type { TimerPersistencePort } from './persistence/timerPersistencePort'
import { createLocalStorageTimerPersistence } from './persistence/localStorageTimerPersistence'
import type { TimerConfig, RunState } from './types'
import { DEFAULT_CONFIG } from './types'
import {
  applyNextSwimmer,
  applyResetAll,
  applySplit,
  applyUndo,
  buildRun,
  clockElapsedMs,
  rehydrateRun,
  toggleClock,
} from './timerLogic'

// Adapter por defecto: localStorage. El día que haya una API en
// FastAPI, se crea un adapter que cumpla TimerPersistencePort y se
// lo pasa como parámetro — nada más de este archivo necesita cambiar.
const defaultPersistence = createLocalStorageTimerPersistence()

// Este hook solo conecta la lógica pura (timerLogic.ts) con useState y
// con la persistencia. Hay UN solo cronómetro (run.clock) para toda la
// carrera; los andariveles solo guardan sus parciales.
export function useTimerStoreImpl(persistence: TimerPersistencePort = defaultPersistence) {
  const [config, setConfig] = useState<TimerConfig>(DEFAULT_CONFIG)
  const [run, setRun] = useState<RunState | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [, forceTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    persistence.load().then((saved) => {
      if (cancelled) return
      if (saved) {
        setConfig(saved.config ?? DEFAULT_CONFIG)
        setRun(rehydrateRun(saved.run, performance.now(), Date.now()))
      }
      setIsReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [persistence])

  // Persiste cada cambio, pero solo después de la carga inicial.
  useEffect(() => {
    if (!isReady) return
    persistence.save({ config, run })
  }, [config, run, isReady, persistence])

  // Repinta cada 50ms mientras el cronómetro corre. El tiempo real
  // siempre sale de performance.now() (ver clockElapsedMs); esto solo
  // dispara el re-render para que el número se vea avanzar.
  const clockRunning = !!run?.clock.running
  useEffect(() => {
    if (!clockRunning) return
    const id = setInterval(() => forceTick((t) => t + 1), 50)
    return () => clearInterval(id)
  }, [clockRunning])

  const updateConfig = useCallback(
    (updater: TimerConfig | ((prev: TimerConfig) => TimerConfig)) => {
      setConfig((prev) => (typeof updater === 'function' ? updater(prev) : updater))
    },
    [],
  )

  // Arranca una carrera nueva a partir de la configuración actual. Si
  // ya había una con parciales, se pisa: la confirmación es
  // responsabilidad de la pantalla.
  const startRace = useCallback(() => {
    setRun(buildRun(config))
  }, [config])

  // El instante del toque se captura acá, no dentro del updater de
  // setRun (React puede ejecutarlo unos milisegundos después).
  const toggleClockRunning = useCallback(() => {
    const nowPerf = performance.now()
    const nowEpoch = Date.now()
    setRun((prev) => (prev ? toggleClock(prev, nowPerf, nowEpoch) : prev))
  }, [])

  const splitLane = useCallback((index: number, meters: number) => {
    const nowPerf = performance.now()
    setRun((prev) => (prev ? applySplit(prev, index, meters, nowPerf) : prev))
  }, [])

  const undoSplit = useCallback((index: number) => {
    setRun((prev) => (prev ? applyUndo(prev, index) : prev))
  }, [])

  const nextSwimmer = useCallback((index: number) => {
    setRun((prev) => (prev ? applyNextSwimmer(prev, index) : prev))
  }, [])

  // Cronómetro en cero y sin parciales, conservando equipos y nadadores.
  const resetAll = useCallback(() => {
    setRun((prev) => (prev ? applyResetAll(prev) : prev))
  }, [])

  // Vuelve todo a cero: config por defecto y sin carrera.
  const resetEverything = useCallback(() => {
    setConfig(DEFAULT_CONFIG)
    setRun(null)
  }, [])

  const getElapsedMs = () => (run ? clockElapsedMs(run.clock) : 0)

  return {
    isReady,
    config,
    run,
    getElapsedMs,
    updateConfig,
    startRace,
    toggleClock: toggleClockRunning,
    splitLane,
    undoSplit,
    nextSwimmer,
    resetAll,
    resetEverything,
  }
}