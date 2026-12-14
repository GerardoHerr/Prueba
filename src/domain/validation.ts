import type { PhenologicalStage, SyntheticGeneratorParams } from './types'

export interface CropInput {
  name: string
  species: string
  variety?: string
  description?: string
}

export interface StageInput {
  id: string
  name: string
  thresholdGdd: string | number
}

export interface ConfigurationInput {
  cropId: string
  name: string
  startDate: string
  tBase: string | number
  tUpper?: string | number | null
  stages: StageInput[]
}

export interface ValidationErrors {
  fields: Record<string, string>
  stageErrors: Record<string, { name?: string; thresholdGdd?: string }>
  general?: string
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  )
}

export function parseFiniteNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  const normalized = value.trim().replace(',', '.')
  if (normalized === '') return null
  const num = Number(normalized)
  return Number.isFinite(num) ? num : null
}

/**
 * RF-01, RF-03, RB-01, CA-01, CA-03:
 * Nombre y tipo/especie obligatorios. Variedad y descripción opcionales.
 */
export function validateCropInput(input: CropInput): ValidationErrors {
  const fields: Record<string, string> = {}

  if (!input.name || input.name.trim().length === 0) {
    fields.name = 'El nombre del cultivo es obligatorio.'
  }
  if (!input.species || input.species.trim().length === 0) {
    fields.species = 'El tipo o especie del cultivo es obligatorio.'
  }
  if (!/\p{L}/u.test(input.name)) {
    fields.name = 'El nombre del cultivo debe ser un texto.'
  } 
  if (!/\p{L}/u.test(input.species)) {
    fields.species = 'El tipo o especie del cultivo debe ser un texto.'
  }

  return { fields, stageErrors: {} }
}

/**
 * RF-02, RF-03, RF-04, RF-05, RB-02, RB-03, CA-02, CA-03, CA-04:
 * Valida parámetros de configuración y lista de etapas fenológicas.
 * Nota P-02: Se aplica ordenamiento ascendente explícito o rechazo por duplicados/negativos.
 */
export function validateConfigurationInput(
  input: ConfigurationInput,
  cropExists: boolean
): {
  errors: ValidationErrors
  parsed?: {
    name: string
    startDate: string
    tBase: number
    tUpper: number | null
    stages: PhenologicalStage[]
  }
} {
  const fields: Record<string, string> = {}
  const stageErrors: Record<string, { name?: string; thresholdGdd?: string }> = {}
  let general: string | undefined

  if (!cropExists) {
    general = 'El cultivo asociado no existe. No es posible guardar la configuración.'
  }

  if (!input.name || input.name.trim().length === 0) {
    fields.name = 'El nombre de la configuración es obligatorio.'
  }

  if (!input.startDate || !isValidIsoDate(input.startDate)) {
    fields.startDate = 'Ingresa una fecha de inicio válida (formato AAAA-MM-DD).'
  }

  const parsedTBase = parseFiniteNumber(input.tBase)
  if (parsedTBase === null) {
    fields.tBase = 'La temperatura base (Tbase) es obligatoria y debe ser numérica.'
  }

  let parsedTUpper: number | null = null
  const rawTUpper =
    typeof input.tUpper === 'string' ? input.tUpper.trim() : input.tUpper
  if (rawTUpper !== null && rawTUpper !== undefined && rawTUpper !== '') {
    parsedTUpper = parseFiniteNumber(rawTUpper)
    if (parsedTUpper === null) {
      fields.tUpper = 'La temperatura superior (Tsuperior) debe ser un valor numérico válido.'
    } else if (parsedTBase !== null && parsedTUpper <= parsedTBase) {
      fields.tUpper =
        'La temperatura superior (Tsuperior) debe ser estrictamente mayor que Tbase.'
    }
  }

  // RF-04 / P-02: al menos una etapa configurada
  if (!input.stages || input.stages.length === 0) {
    fields.stages = 'Debes registrar al menos una etapa fenológica con su umbral GDD.'
  }

  const parsedStages: PhenologicalStage[] = []
  const seenThresholds = new Map<number, string>()

  for (const stage of input.stages) {
    const rowErr: { name?: string; thresholdGdd?: string } = {}
    const cleanName = stage.name ? stage.name.trim() : ''
    if (!cleanName) {
      rowErr.name = 'El nombre de la etapa es obligatorio.'
    }

    const threshold = parseFiniteNumber(stage.thresholdGdd)
    if (threshold === null) {
      rowErr.thresholdGdd = 'El umbral GDD debe ser un número válido.'
    } else if (threshold <= 0) {
      rowErr.thresholdGdd = 'El umbral GDD no puede ser cero o negativo.'
    } else if (seenThresholds.has(threshold)) {
      rowErr.thresholdGdd = `El umbral ${threshold} GDD está duplicado con otra etapa (P-02).`
    } else {
      seenThresholds.set(threshold, stage.id)
    }

    if (rowErr.name || rowErr.thresholdGdd) {
      stageErrors[stage.id] = rowErr
    } else if (threshold !== null) {
      parsedStages.push({
        id: stage.id,
        name: cleanName,
        thresholdGdd: threshold,
        order: 0
      })
    }
  }

  // Verificar orden ascendente explícito (RF-05 / CA-04)
  // Se exige orden ascendente en la lista o se informa claramente qué fila rompe el orden.
  for (let i = 1; i < input.stages.length; i++) {
    const prevVal = parseFiniteNumber(input.stages[i - 1].thresholdGdd)
    const currVal = parseFiniteNumber(input.stages[i].thresholdGdd)
    if (
      prevVal !== null &&
      currVal !== null &&
      prevVal > 0 &&
      currVal > 0 &&
      currVal < prevVal &&
      !stageErrors[input.stages[i].id]?.thresholdGdd
    ) {
      stageErrors[input.stages[i].id] = {
        ...stageErrors[input.stages[i].id],
        thresholdGdd:
          'Los umbrales deben estar en orden ascendente (usa "Ordenar por umbral" o ajusta el valor).'
      }
    }
  }

  const hasErrors =
    Boolean(general) ||
    Object.keys(fields).length > 0 ||
    Object.keys(stageErrors).length > 0

  if (hasErrors || parsedTBase === null) {
    return { errors: { fields, stageErrors, general } }
  }

  const orderedStages = parsedStages
    .slice()
    .sort((a, b) => a.thresholdGdd - b.thresholdGdd)
    .map((stage, index) => ({
      ...stage,
      order: index + 1
    }))

  return {
    errors: { fields: {}, stageErrors: {} },
    parsed: {
      name: input.name.trim(),
      startDate: input.startDate,
      tBase: parsedTBase,
      tUpper: parsedTUpper,
      stages: orderedStages
    }
  }
}

export function validateGeneratorParams(params: SyntheticGeneratorParams): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!Number.isInteger(params.days) || params.days < 1 || params.days > 365) {
    errors.days = 'Ingresa una duración entera entre 1 y 365 días (provisional P-03).'
  }
  if (!Number.isFinite(params.minTempRangeLow) || !Number.isFinite(params.minTempRangeHigh)) {
    errors.minTempRange = 'El rango de temperatura mínima debe contener números válidos.'
  } else if (params.minTempRangeLow > params.minTempRangeHigh) {
    errors.minTempRange = 'El límite inferior de Tmin no puede superar al límite superior.'
  } else if (params.minTempRangeLow < -50 || params.minTempRangeHigh > 60) {
    errors.minTempRange = 'Usa valores térmicos plausibles entre -50 °C y 60 °C (provisional P-03).'
  }

  if (
    !Number.isFinite(params.diurnalAmplitudeMin) ||
    !Number.isFinite(params.diurnalAmplitudeMax)
  ) {
    errors.amplitude = 'La amplitud térmica diaria debe ser numérica.'
  } else if (params.diurnalAmplitudeMin < 0) {
    errors.amplitude = 'La amplitud térmica diaria no puede ser negativa.'
  } else if (params.diurnalAmplitudeMin > params.diurnalAmplitudeMax) {
    errors.amplitude = 'La amplitud mínima no puede superar a la amplitud máxima.'
  }

  if (!Number.isFinite(params.seed)) {
    errors.seed = 'La semilla debe ser un valor numérico.'
  }

  if (params.generateHourly && (!Number.isInteger(params.hoursPerDay) || params.hoursPerDay < 1 || params.hoursPerDay > 24)) {
    errors.hoursPerDay = 'Las horas simuladas por día deben estar entre 1 y 24.'
  }

  return errors
}
