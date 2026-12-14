/**
 * Modelo conceptual del módulo GDD (Prototipo experimental UNL).
 * Mantiene separación entre entidades de configuración, datos térmicos simulados
 * y resultados de cálculo orientativos.
 */

export type TemperatureOrigin = 'SIMULATED'

export type GddMethod = 'hourly_primary' | 'daily_minmax_alt'

export interface Crop {
  id: string
  name: string
  species: string
  variety?: string
  description?: string
  createdAt: string
  updatedAt: string
}

export interface PhenologicalStage {
  id: string
  name: string
  thresholdGdd: number
  order: number
}

export interface CropConfiguration {
  id: string
  cropId: string
  name: string
  startDate: string // YYYY-MM-DD
  tBase: number
  tUpper?: number | null
  stages: PhenologicalStage[]
  createdAt: string
  updatedAt: string
}

export interface SimulatedHourlyReading {
  hour: number // 0..23
  values: number[]
}

export interface SimulatedDailyRecord {
  date: string // YYYY-MM-DD
  tMin: number
  tMax: number
  hourlyReadings?: SimulatedHourlyReading[]
  origin: TemperatureOrigin
  isValid: boolean
  validationError?: string
}

export interface ProvisionalCalculationOptions {
  /** P-01 / RB-07: Método bajo evaluación mientras no se confirme la regla definitiva */
  method: GddMethod
  /** Sec. 11.5: Cantidad mínima de horas para considerar completo un día en método horario */
  minHoursForCompleteDay: number
  /** Sec. 11.3: Usar método diario mín/máx cuando faltan horas suficientes */
  allowFallbackToDailyWhenIncomplete: boolean
  /** Sec. 11.5: Incluir la fecha de inicio en el primer día de acumulación */
  includeStartDate: boolean
  /** P-02 / Sec. 11.5: true => acumulado >= umbral; false => acumulado > umbral */
  inclusiveThresholdBoundary: boolean
  /** P-01 / Sec. 11.5: Decimales solo para visualización (sin truncar cálculo interno) */
  displayDecimals: number
  /** Sec. 11.5: Unidad mostrada provisionalmente */
  temperatureUnit: '°C'
}

export type StageBoundaryState =
  | 'NO_STAGES'
  | 'BEFORE_FIRST'
  | 'IN_STAGE'
  | 'AFTER_LAST'

export interface EstimatedStageStatus {
  state: StageBoundaryState
  label: string
  stageId?: string
  stageName?: string
  thresholdGdd?: number
  nextStageName?: string
  nextThresholdGdd?: number
}

export interface GddDailyResult {
  date: string
  tMin: number | null
  tMax: number | null
  origin: TemperatureOrigin
  methodApplied: GddMethod | 'skipped'
  coverageLabel: string
  hoursAvailable: number
  isComplete: boolean
  dailyGdd: number
  accumulatedGdd: number
  estimatedStage: EstimatedStageStatus
  warning?: string
}

export interface GddCalculationSummary {
  totalDays: number
  validDays: number
  skippedDays: number
  incompleteDays: number
  totalAccumulatedGdd: number
  finalStage: EstimatedStageStatus
  methodConfigured: GddMethod
  hasFallbackDays: boolean
  hasDiscontinuities: boolean
}

export interface GddCalculationOutput {
  dailyResults: GddDailyResult[]
  summary: GddCalculationSummary
  optionsUsed: ProvisionalCalculationOptions
}

export interface SyntheticGeneratorParams {
  /** P-03: Duración de la serie en días */
  days: number
  /** P-03: Rango mínimo base ingresado por el usuario para generar temperaturas */
  minTempRangeLow: number
  minTempRangeHigh: number
  /** P-03: Amplitud térmica diaria base */
  diurnalAmplitudeMin: number
  diurnalAmplitudeMax: number
  /** P-03: Semilla para reproducibilidad */
  seed: number
  /** P-01 / P-03: Generar también lecturas horarias (24h) o solo mín/máx diario */
  generateHourly: boolean
  /** Sec. 11.4: Horas a generar por día cuando generateHourly = true */
  hoursPerDay: number
}

export interface SimulationRun {
  id: string
  configurationId: string
  executedAt: string
  origin: TemperatureOrigin
  generatorParams: SyntheticGeneratorParams
  calculationOptions: ProvisionalCalculationOptions
  records: SimulatedDailyRecord[]
}
