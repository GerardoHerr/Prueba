import type {
  SimulatedDailyRecord,
  SimulatedHourlyReading,
  SyntheticGeneratorParams
} from '@/domain/types'
import { isValidIsoDate, parseFiniteNumber } from '@/domain/validation'
import type { ITemperatureSource } from './ITemperatureSource'

/**
 * PRNG determinista (Mulberry32) para garantizar reproducibilidad con semilla (P-03).
 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function addDaysIso(startIso: string, offsetDays: number): string {
  const [y, m, d] = startIso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + offsetDays))
  const yyyy = date.getUTCFullYear()
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(date.getUTCDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/**
 * Generador sintético provisional (RF-08, P-03).
 * Todos los registros producidos se etiquetan explícitamente como origin: 'SIMULATED'.
 */
export class SyntheticTemperatureSource implements ITemperatureSource {
  readonly sourceId = 'synthetic-prng-v1'
  readonly originLabel = 'Generador sintético local (datos simulados)'

  generateSeries(
    startDate: string,
    params: SyntheticGeneratorParams
  ): SimulatedDailyRecord[] {
    if (!isValidIsoDate(startDate)) {
      throw new Error('La fecha de inicio para la simulación no es válida.')
    }

    const rng = createSeededRng(Math.trunc(params.seed))
    const records: SimulatedDailyRecord[] = []

    for (let dayIndex = 0; dayIndex < params.days; dayIndex++) {
      const date = addDaysIso(startDate, dayIndex)
      const tMinRaw =
        params.minTempRangeLow +
        rng() * (params.minTempRangeHigh - params.minTempRangeLow)
      const amplitudeRaw =
        params.diurnalAmplitudeMin +
        rng() * (params.diurnalAmplitudeMax - params.diurnalAmplitudeMin)

      const tMin = round2(tMinRaw)
      const tMax = round2(tMinRaw + amplitudeRaw)

      let hourlyReadings: SimulatedHourlyReading[] | undefined

      if (params.generateHourly) {
        hourlyReadings = []
        const hoursCount = Math.min(24, Math.max(1, params.hoursPerDay))
        const mean = (tMin + tMax) / 2
        const halfAmp = (tMax - tMin) / 2

        // Curva diurna sintética con mínimo cercano a las 05:00 y máximo cercano a las 14:00
        for (let h = 0; h < hoursCount; h++) {
          const phase = ((h - 5) / 24) * 2 * Math.PI - Math.PI / 2
          const baseHourly = mean + halfAmp * Math.sin(phase)
          const microNoise = (rng() - 0.5) * 0.6
          const val = round2(Math.min(tMax, Math.max(tMin, baseHourly + microNoise)))
          hourlyReadings.push({
            hour: h,
            values: [val]
          })
        }
      }

      const isValid =
        Number.isFinite(tMin) && Number.isFinite(tMax) && tMin <= tMax

      records.push({
        date,
        tMin,
        tMax,
        hourlyReadings,
        origin: 'SIMULATED',
        isValid,
        validationError: isValid ? undefined : 'Tmin mayor que Tmax'
      })
    }

    return records
  }
}

/**
 * Permite importar manualmente filas sintéticas (fecha,tmin,tmax) para probar
 * escenarios específicos o casos límite (ej. Tmin > Tmax, fechas discontinuas).
 */
export function parseManualDailySeries(rawText: string): {
  records: SimulatedDailyRecord[]
  lineErrors: string[]
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'))

  const records: SimulatedDailyRecord[] = []
  const lineErrors: string[] = []

  lines.forEach((line, idx) => {
    const parts = line.split(/[;,\t]+/).map((p) => p.trim())
    if (parts.length < 3) {
      lineErrors.push(`Línea ${idx + 1}: formato esperado AAAA-MM-DD, Tmin, Tmax.`)
      return
    }

    const [dateStr, tMinStr, tMaxStr] = parts
    if (!isValidIsoDate(dateStr)) {
      lineErrors.push(`Línea ${idx + 1}: fecha inválida "${dateStr}".`)
      return
    }

    const tMin = parseFiniteNumber(tMinStr)
    const tMax = parseFiniteNumber(tMaxStr)

    if (tMin === null || tMax === null) {
      records.push({
        date: dateStr,
        tMin: Number.NaN,
        tMax: Number.NaN,
        origin: 'SIMULATED',
        isValid: false,
        validationError: `Línea ${idx + 1}: temperatura no finita o no numérica (Sec. 12).`
      })
      return
    }

    if (tMin > tMax) {
      records.push({
        date: dateStr,
        tMin,
        tMax,
        origin: 'SIMULATED',
        isValid: false,
        validationError: `Tmin (${tMin}) es mayor que Tmax (${tMax}) (Sec. 12).`
      })
      return
    }

    records.push({
      date: dateStr,
      tMin,
      tMax,
      origin: 'SIMULATED',
      isValid: true
    })
  })

  return { records, lineErrors }
}

export const defaultTemperatureSource = new SyntheticTemperatureSource()
