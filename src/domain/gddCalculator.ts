import type {
  CropConfiguration,
  EstimatedStageStatus,
  GddCalculationOutput,
  GddDailyResult,
  PhenologicalStage,
  ProvisionalCalculationOptions,
  SimulatedDailyRecord
} from './types'

export const DEFAULT_PROVISIONAL_OPTIONS: ProvisionalCalculationOptions = {
  method: 'hourly_primary',
  minHoursForCompleteDay: 24,
  allowFallbackToDailyWhenIncomplete: true,
  includeStartDate: true,
  inclusiveThresholdBoundary: true,
  displayDecimals: 2,
  temperatureUnit: '°C'
}

/**
 * Sec. 11.2: Método principal descrito: temperaturas horarias.
 * 1. Ajustar lecturas con Tsuperior si está definida.
 * 2. Promediar lecturas por cada hora h disponible.
 * 3. Aporte_h = max(0, promedio_h - Tbase) / 24.
 * 4. GDD_diario = suma(aporte_h).
 */
export function calculateHourlyDayGdd(
  record: SimulatedDailyRecord,
  tBase: number,
  tUpper: number | null | undefined
): { gdd: number; hoursAvailable: number; hasInvalidValues: boolean } {
  const hours = record.hourlyReadings ?? []
  let dailySum = 0
  let validHours = 0
  let hasInvalidValues = false

  const seenHours = new Set<number>()

  for (const hourSlot of hours) {
    if (
      !Number.isInteger(hourSlot.hour) ||
      hourSlot.hour < 0 ||
      hourSlot.hour > 23 ||
      seenHours.has(hourSlot.hour)
    ) {
      hasInvalidValues = true
      continue
    }
    seenHours.add(hourSlot.hour)

    const finiteValues = hourSlot.values.filter((v) => Number.isFinite(v))
    if (finiteValues.length !== hourSlot.values.length) {
      hasInvalidValues = true
    }
    if (finiteValues.length === 0) continue

    const adjusted = finiteValues.map((v) =>
      tUpper !== null && tUpper !== undefined ? Math.min(v, tUpper) : v
    )
    const avgHour = adjusted.reduce((acc, v) => acc + v, 0) / adjusted.length
    const contribution = Math.max(0, avgHour - tBase) / 24
    dailySum += contribution
    validHours += 1
  }

  return { gdd: dailySum, hoursAvailable: validHours, hasInvalidValues }
}

/**
 * Sec. 11.3: Método alternativo descrito: temperaturas mínima y máxima.
 * - Cuando Tsuperior está configurada:
 *     Tmax_ajustada = min(Tmax, Tsuperior)
 *     Tmin_ajustada = max(Tmin, Tbase)
 * - Cuando NO está configurada Tsuperior:
 *     Se conservan Tmax y Tmin originales.
 * - promedio_diario = (Tmax_ajustada + Tmin_ajustada) / 2
 * - GDD_diario = max(0, promedio_diario - Tbase)
 */
export function calculateDailyMinMaxGdd(
  tMin: number,
  tMax: number,
  tBase: number,
  tUpper: number | null | undefined
): number {
  const hasUpper = tUpper !== null && tUpper !== undefined && Number.isFinite(tUpper)
  const adjustedMax = hasUpper ? Math.min(tMax, tUpper as number) : tMax
  const adjustedMin = hasUpper ? Math.max(tMin, tBase) : tMin
  const dailyAvg = (adjustedMax + adjustedMin) / 2
  return Math.max(0, dailyAvg - tBase)
}

/**
 * RF-11, RB-05, P-02, Sec. 12:
 * Compara el GDD acumulado con los umbrales ordenados ascendentemente.
 * Mantiene explícito el estado previo a la primera etapa y posterior a la última
 * sin extrapolar etapas inexistentes.
 */
export function estimateStageFromAccumulated(
  accumulatedGdd: number,
  stages: PhenologicalStage[],
  inclusiveBoundary: boolean
): EstimatedStageStatus {
  if (!stages || stages.length === 0) {
    return {
      state: 'NO_STAGES',
      label: 'Sin etapas configuradas (faltan umbrales, P-02)'
    }
  }

  const ordered = stages.slice().sort((a, b) => a.thresholdGdd - b.thresholdGdd)
  const meets = (acc: number, threshold: number) =>
    inclusiveBoundary ? acc >= threshold : acc > threshold

  const first = ordered[0]
  if (!meets(accumulatedGdd, first.thresholdGdd)) {
    return {
      state: 'BEFORE_FIRST',
      label: `Previo a la primera etapa (${first.name})`,
      nextStageName: first.name,
      nextThresholdGdd: first.thresholdGdd
    }
  }

  let matchedIndex = 0
  for (let i = 0; i < ordered.length; i++) {
    if (meets(accumulatedGdd, ordered[i].thresholdGdd)) {
      matchedIndex = i
    }
  }

  const matched = ordered[matchedIndex]
  const isLast = matchedIndex === ordered.length - 1

  if (isLast) {
    return {
      state: 'AFTER_LAST',
      label: `${matched.name} (último umbral alcanzado/superado)`,
      stageId: matched.id,
      stageName: matched.name,
      thresholdGdd: matched.thresholdGdd
    }
  }

  const next = ordered[matchedIndex + 1]
  return {
    state: 'IN_STAGE',
    label: matched.name,
    stageId: matched.id,
    stageName: matched.name,
    thresholdGdd: matched.thresholdGdd,
    nextStageName: next.name,
    nextThresholdGdd: next.thresholdGdd
  }
}

function daysDiff(prevIso: string, nextIso: string): number {
  const [y1, m1, d1] = prevIso.split('-').map(Number)
  const [y2, m2, d2] = nextIso.split('-').map(Number)
  const t1 = Date.UTC(y1, m1 - 1, d1)
  const t2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((t2 - t1) / 86_400_000)
}

/**
 * RF-09, RF-10, RF-11, Sec. 11.4, Sec. 12:
 * Ejecuta el cálculo determinista diario y acumulado para una configuración y una serie térmica.
 * Conserva precisión interna completa; el redondeo se aplica únicamente al formatear en vista.
 */
export function calculateGddSeries(
  configuration: Pick<CropConfiguration, 'startDate' | 'tBase' | 'tUpper' | 'stages'>,
  records: SimulatedDailyRecord[],
  options: ProvisionalCalculationOptions = DEFAULT_PROVISIONAL_OPTIONS
): GddCalculationOutput {
  const sortedRecords = records
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((r) =>
      options.includeStartDate
        ? r.date >= configuration.startDate
        : r.date > configuration.startDate
    )

  const dailyResults: GddDailyResult[] = []
  let accumulatedGdd = 0
  let validDays = 0
  let skippedDays = 0
  let incompleteDays = 0
  let hasFallbackDays = false
  let hasDiscontinuities = false

  for (let i = 0; i < sortedRecords.length; i++) {
    const rec = sortedRecords[i]
    if (i > 0 && daysDiff(sortedRecords[i - 1].date, rec.date) > 1) {
      hasDiscontinuities = true
    }

    const finiteMinMax =
      Number.isFinite(rec.tMin) &&
      Number.isFinite(rec.tMax) &&
      rec.tMin <= rec.tMax

    if (!rec.isValid || !finiteMinMax) {
      skippedDays += 1
      dailyResults.push({
        date: rec.date,
        tMin: Number.isFinite(rec.tMin) ? rec.tMin : null,
        tMax: Number.isFinite(rec.tMax) ? rec.tMax : null,
        origin: rec.origin,
        methodApplied: 'skipped',
        coverageLabel: 'Registro inválido (omitido)',
        hoursAvailable: 0,
        isComplete: false,
        dailyGdd: 0,
        accumulatedGdd,
        estimatedStage: estimateStageFromAccumulated(
          accumulatedGdd,
          configuration.stages,
          options.inclusiveThresholdBoundary
        ),
        warning:
          rec.validationError ||
          (!finiteMinMax
            ? 'Temperatura inválida o Tmin mayor que Tmax (Sec. 12).'
            : 'Registro marcado como inválido.')
      })
      continue
    }

    let methodApplied: 'hourly_primary' | 'daily_minmax_alt' = options.method
    let dailyGdd = 0
    let hoursAvailable = rec.hourlyReadings?.length ?? 0
    let isComplete = true
    let coverageLabel = ''
    let warning: string | undefined

    if (options.method === 'hourly_primary') {
      const hourlyRes = calculateHourlyDayGdd(
        rec,
        configuration.tBase,
        configuration.tUpper
      )
      hoursAvailable = hourlyRes.hoursAvailable

      if (hoursAvailable >= options.minHoursForCompleteDay) {
        dailyGdd = hourlyRes.gdd
        coverageLabel = `${hoursAvailable}/24 h (${Math.round((hoursAvailable / 24) * 100)}%)`
        if (hourlyRes.hasInvalidValues) {
          warning = 'Algunas lecturas horarias inválidas fueron omitidas.'
        }
      } else if (options.allowFallbackToDailyWhenIncomplete) {
        methodApplied = 'daily_minmax_alt'
        hasFallbackDays = true
        incompleteDays += 1
        isComplete = hoursAvailable > 0 ? false : false
        dailyGdd = calculateDailyMinMaxGdd(
          rec.tMin,
          rec.tMax,
          configuration.tBase,
          configuration.tUpper
        )
        coverageLabel = `Mín/Máx alternativo (${hoursAvailable}/24 h)`
        warning =
          'Horas insuficientes para método horario; se aplicó método alternativo mín/máx (Sec. 11.3).'
      } else {
        isComplete = false
        incompleteDays += 1
        dailyGdd = hourlyRes.gdd
        coverageLabel = `Parcial ${hoursAvailable}/24 h (incompleto)`
        warning =
          'Día incompleto respecto al mínimo provisional de horas (Sec. 11.5 / P-01).'
      }
    } else {
      dailyGdd = calculateDailyMinMaxGdd(
        rec.tMin,
        rec.tMax,
        configuration.tBase,
        configuration.tUpper
      )
      coverageLabel = 'Mín/Máx diario'
    }

    validDays += 1
    accumulatedGdd += dailyGdd

    dailyResults.push({
      date: rec.date,
      tMin: rec.tMin,
      tMax: rec.tMax,
      origin: rec.origin,
      methodApplied,
      coverageLabel,
      hoursAvailable,
      isComplete,
      dailyGdd,
      accumulatedGdd,
      estimatedStage: estimateStageFromAccumulated(
        accumulatedGdd,
        configuration.stages,
        options.inclusiveThresholdBoundary
      ),
      warning
    })
  }

  const finalStage = estimateStageFromAccumulated(
    accumulatedGdd,
    configuration.stages,
    options.inclusiveThresholdBoundary
  )

  return {
    dailyResults,
    summary: {
      totalDays: sortedRecords.length,
      validDays,
      skippedDays,
      incompleteDays,
      totalAccumulatedGdd: accumulatedGdd,
      finalStage,
      methodConfigured: options.method,
      hasFallbackDays,
      hasDiscontinuities
    },
    optionsUsed: options
  }
}

export function formatGdd(value: number, decimals = 2): string {
  return value.toFixed(decimals)
}
