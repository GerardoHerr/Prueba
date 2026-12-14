import { describe, expect, it } from 'vitest'
import {
  calculateDailyMinMaxGdd,
  calculateGddSeries,
  calculateHourlyDayGdd,
  DEFAULT_PROVISIONAL_OPTIONS,
  estimateStageFromAccumulated
} from '@/domain/gddCalculator'
import {
  validateConfigurationInput,
  validateCropInput
} from '@/domain/validation'
import { SyntheticTemperatureSource } from '@/services/temperatureSource/syntheticTemperatureSource'

describe('Validaciones de cultivo, configuración y etapas (CA-01 a CA-04)', () => {
  it('rechaza cultivo sin nombre o sin especie (CA-03)', () => {
    const res = validateCropInput({ name: '   ', species: '' })
    expect(res.fields.name).toBeTruthy()
    expect(res.fields.species).toBeTruthy()
  })

  it('acepta cultivo con nombre y especie válidos (CA-01)', () => {
    const res = validateCropInput({ name: 'Maíz', species: 'Zea mays' })
    expect(Object.keys(res.fields)).toHaveLength(0)
  })

  it('rechaza umbrales negativos, duplicados o no ascendentes y Tsuperior <= Tbase (CA-04)', () => {
    const res = validateConfigurationInput(
      {
        cropId: 'crop_1',
        name: 'Ciclo 1',
        startDate: '2026-12-01',
        tBase: '10',
        tUpper: '10',
        stages: [
          { id: 's1', name: 'Emergencia', thresholdGdd: '-5' },
          { id: 's2', name: 'Vegetativa', thresholdGdd: '100' },
          { id: 's3', name: 'Floración', thresholdGdd: '100' }
        ]
      },
      true
    )

    expect(res.parsed).toBeUndefined()
    expect(res.errors.fields.tUpper).toBeTruthy()
    expect(res.errors.stageErrors.s1?.thresholdGdd).toBeTruthy()
    expect(res.errors.stageErrors.s3?.thresholdGdd).toBeTruthy()
  })

  it('acepta configuración válida con etapas en orden ascendente (CA-02, CA-04)', () => {
    const res = validateConfigurationInput(
      {
        cropId: 'crop_1',
        name: 'Ciclo piloto',
        startDate: '2026-12-01',
        tBase: '10',
        tUpper: '30',
        stages: [
          { id: 's1', name: 'Emergencia', thresholdGdd: '80' },
          { id: 's2', name: 'Floración', thresholdGdd: '500' }
        ]
      },
      true
    )

    expect(res.parsed).toBeDefined()
    expect(res.parsed?.stages[0].order).toBe(1)
    expect(res.parsed?.stages[1].order).toBe(2)
  })
})

describe('Cálculo GDD según ejemplos de la especificación (Sec. 11.2 y 11.3)', () => {
  it('reproduce el ejemplo del método horario principal (Sec. 11.2)', () => {
    const result = calculateHourlyDayGdd(
      {
        date: '2026-12-01',
        tMin: 28,
        tMax: 34,
        hourlyReadings: [{ hour: 12, values: [28, 32, 34] }],
        origin: 'SIMULATED',
        isValid: true
      },
      10,
      30
    )

    expect(result.hoursAvailable).toBe(1)
    expect(result.gdd).toBeCloseTo(0.80555, 3)
  })

  it('reproduce el ejemplo del método alternativo diario mín/máx (Sec. 11.3)', () => {
    const gdd = calculateDailyMinMaxGdd(8, 34, 10, 30)
    expect(gdd).toBe(10)
  })

  it('conserva Tmin y Tmax originales cuando Tsuperior no está configurada (Sec. 11.3)', () => {
    const gdd = calculateDailyMinMaxGdd(8, 34, 10, null)
    // (34 + 8)/2 - 10 = 21 - 10 = 11
    expect(gdd).toBe(11)
  })
})

describe('Estimación orientativa de etapas y casos límite (Sec. 12)', () => {
  const stages = [
    { id: 's1', name: 'Emergencia', thresholdGdd: 50, order: 1 },
    { id: 's2', name: 'Floración', thresholdGdd: 150, order: 2 }
  ]

  it('maneja estado previo a la primera etapa y posterior al último umbral sin extrapolar', () => {
    const before = estimateStageFromAccumulated(25, stages, true)
    expect(before.state).toBe('BEFORE_FIRST')

    const exact = estimateStageFromAccumulated(50, stages, true)
    expect(exact.state).toBe('IN_STAGE')
    expect(exact.stageName).toBe('Emergencia')

    const strict = estimateStageFromAccumulated(50, stages, false)
    expect(strict.state).toBe('BEFORE_FIRST')

    const after = estimateStageFromAccumulated(300, stages, true)
    expect(after.state).toBe('AFTER_LAST')
    expect(after.stageName).toBe('Floración')
  })

  it('omite registros inválidos (Tmin > Tmax) y marca discontinuidades', () => {
    const output = calculateGddSeries(
      {
        startDate: '2026-12-01',
        tBase: 10,
        tUpper: 30,
        stages
      },
      [
        {
          date: '2026-12-01',
          tMin: 12,
          tMax: 24,
          origin: 'SIMULATED',
          isValid: true
        },
        {
          date: '2026-12-03',
          tMin: 26,
          tMax: 14,
          origin: 'SIMULATED',
          isValid: false,
          validationError: 'Tmin > Tmax'
        }
      ],
      {
        ...DEFAULT_PROVISIONAL_OPTIONS,
        method: 'daily_minmax_alt'
      }
    )

    expect(output.summary.hasDiscontinuities).toBe(true)
    expect(output.summary.validDays).toBe(1)
    expect(output.summary.skippedDays).toBe(1)
    expect(output.summary.totalAccumulatedGdd).toBe(8)
  })
})

describe('Fuente sintética desacoplada (RF-08, RB-06)', () => {
  it('genera series reproducibles con semilla y marca cada registro como SIMULATED', () => {
    const src = new SyntheticTemperatureSource()
    const params = {
      days: 5,
      minTempRangeLow: 10,
      minTempRangeHigh: 14,
      diurnalAmplitudeMin: 8,
      diurnalAmplitudeMax: 12,
      seed: 42,
      generateHourly: true,
      hoursPerDay: 24
    }

    const run1 = src.generateSeries('2026-12-01', params)
    const run2 = src.generateSeries('2026-12-01', params)

    expect(run1).toHaveLength(5)
    expect(run1).toEqual(run2)
    expect(run1.every((r) => r.origin === 'SIMULATED' && r.isValid)).toBe(true)
    expect(run1[0].hourlyReadings).toHaveLength(24)
  })
})
