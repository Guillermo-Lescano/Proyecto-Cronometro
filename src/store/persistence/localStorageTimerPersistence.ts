import type { TimerPersistencePort, PersistedTimerState } from './timerPersistencePort'
import { DEFAULT_CONFIG } from '../types'

// v2: un solo cronómetro global (RunState = { clock, lanes }) y
// "metros por tirada" en vez de "parciales por nadador".
const STORAGE_KEY = 'nat-react-v2'
// v1: un cronómetro por andarivel. No se puede reusar la carrera
// guardada (es otro modelo de datos), pero sí rescatamos equipos y
// nadadores para que no haya que volver a cargarlos.
const LEGACY_KEY = 'nat-react-v1'

function isValidState(value: unknown): value is PersistedTimerState {
  const v = value as Partial<PersistedTimerState> | null
  if (!v || typeof v !== 'object') return false
  if (!v.config || !Array.isArray(v.config.cfg) || v.config.cfg.length === 0) return false
  if (v.run === null || v.run === undefined) return true
  return typeof v.run === 'object' && !!v.run.clock && Array.isArray(v.run.lanes)
}

function migrateLegacy(raw: unknown): PersistedTimerState | null {
  const cfg = (raw as { config?: { cfg?: unknown } } | null)?.config?.cfg
  if (!Array.isArray(cfg) || cfg.length === 0) return null
  return {
    config: {
      sessionMinutes: DEFAULT_CONFIG.sessionMinutes,
      cfg: cfg.slice(0, 10).map((c) => {
        const sw: string[] = Array.isArray(c?.sw)
          ? c.sw.filter((x: unknown): x is string => typeof x === 'string')
          : []
        return {
          team: typeof c?.team === 'string' ? c.team : '',
          stintM: 50,
          sw: sw.length > 0 ? sw : [''],
        }
      }),
    },
    run: null,
  }
}

export function createLocalStorageTimerPersistence(): TimerPersistencePort {
  return {
    async load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed: unknown = JSON.parse(raw)
          return isValidState(parsed) ? parsed : null
        }
        const legacy = localStorage.getItem(LEGACY_KEY)
        return legacy ? migrateLegacy(JSON.parse(legacy)) : null
      } catch {
        // JSON corrupto, localStorage deshabilitado, etc. — arrancamos
        // de cero en vez de romper la app.
        return null
      }
    },
    async save(state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch {
        // Cuota llena, modo privado, etc. No es crítico: el estado
        // sigue vivo en memoria aunque no se pueda persistir.
      }
    },
  }
}