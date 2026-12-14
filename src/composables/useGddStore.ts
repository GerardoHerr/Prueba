import { reactive, readonly } from 'vue'
import type {
  Crop,
  CropConfiguration,
  ProvisionalCalculationOptions,
  SimulatedDailyRecord,
  SimulationRun,
  SyntheticGeneratorParams
} from '@/domain/types'
import {
  validateConfigurationInput,
  validateCropInput,
  type ConfigurationInput,
  type CropInput,
  type ValidationErrors
} from '@/domain/validation'
import { gddRepository } from '@/services/storage/repository'
import { defaultTemperatureSource } from '@/services/temperatureSource/syntheticTemperatureSource'

interface GddState {
  crops: Crop[]
  configurations: CropConfiguration[]
  simulations: SimulationRun[]
}

const state = reactive<GddState>({
  crops: gddRepository.getCrops(),
  configurations: gddRepository.getConfigurations(),
  simulations: gddRepository.getSimulations()
})

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

export function useGddStore() {
  function getCropById(cropId: string): Crop | undefined {
    return state.crops.find((c) => c.id === cropId)
  }

  function getConfigurationsForCrop(cropId: string): CropConfiguration[] {
    return state.configurations
      .filter((cfg) => cfg.cropId === cropId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  function getConfigurationById(configId: string): CropConfiguration | undefined {
    return state.configurations.find((cfg) => cfg.id === configId)
  }

  function getLatestSimulationForConfig(
    configId: string
  ): SimulationRun | undefined {
    const matching = state.simulations
      .filter((run) => run.configurationId === configId)
      .sort((a, b) => b.executedAt.localeCompare(a.executedAt))
    return matching[0]
  }

  function createCrop(input: CropInput): {
    ok: boolean
    crop?: Crop
    errors?: ValidationErrors
  } {
    const errors = validateCropInput(input)
    if (Object.keys(errors.fields).length > 0) {
      return { ok: false, errors }
    }

    const now = new Date().toISOString()
    const crop: Crop = {
      id: generateId('crop'),
      name: input.name.trim(),
      species: input.species.trim(),
      variety: input.variety?.trim() || undefined,
      description: input.description?.trim() || undefined,
      createdAt: now,
      updatedAt: now
    }

    const next = [...state.crops, crop]
    gddRepository.saveCrops(next)
    state.crops = next
    return { ok: true, crop }
  }

  function updateCrop(
    cropId: string,
    input: CropInput
  ): { ok: boolean; crop?: Crop; errors?: ValidationErrors } {
    const existing = getCropById(cropId)
    if (!existing) {
      return {
        ok: false,
        errors: {
          fields: {},
          stageErrors: {},
          general: 'El cultivo solicitado no existe.'
        }
      }
    }

    const errors = validateCropInput(input)
    if (Object.keys(errors.fields).length > 0) {
      return { ok: false, errors }
    }

    const updated: Crop = {
      ...existing,
      name: input.name.trim(),
      species: input.species.trim(),
      variety: input.variety?.trim() || undefined,
      description: input.description?.trim() || undefined,
      updatedAt: new Date().toISOString()
    }

    const next = state.crops.map((c) => (c.id === cropId ? updated : c))
    gddRepository.saveCrops(next)
    state.crops = next
    return { ok: true, crop: updated }
  }

  function createConfiguration(input: ConfigurationInput): {
    ok: boolean
    configuration?: CropConfiguration
    errors?: ValidationErrors
  } {
    const cropExists = Boolean(getCropById(input.cropId))
    const { errors, parsed } = validateConfigurationInput(input, cropExists)
    if (!parsed) {
      return { ok: false, errors }
    }

    const now = new Date().toISOString()
    const configuration: CropConfiguration = {
      id: generateId('cfg'),
      cropId: input.cropId,
      name: parsed.name,
      startDate: parsed.startDate,
      tBase: parsed.tBase,
      tUpper: parsed.tUpper,
      stages: parsed.stages,
      createdAt: now,
      updatedAt: now
    }

    const next = [...state.configurations, configuration]
    gddRepository.saveConfigurations(next)
    state.configurations = next
    return { ok: true, configuration }
  }

  function updateConfiguration(
    configId: string,
    input: ConfigurationInput
  ): {
    ok: boolean
    configuration?: CropConfiguration
    errors?: ValidationErrors
  } {
    const existing = getConfigurationById(configId)
    if (!existing) {
      return {
        ok: false,
        errors: {
          fields: {},
          stageErrors: {},
          general: 'La configuración solicitada no existe.'
        }
      }
    }

    const cropExists = Boolean(getCropById(existing.cropId))
    const { errors, parsed } = validateConfigurationInput(
      { ...input, cropId: existing.cropId },
      cropExists
    )
    if (!parsed) {
      return { ok: false, errors }
    }

    const updated: CropConfiguration = {
      ...existing,
      name: parsed.name,
      startDate: parsed.startDate,
      tBase: parsed.tBase,
      tUpper: parsed.tUpper,
      stages: parsed.stages,
      updatedAt: new Date().toISOString()
    }

    const next = state.configurations.map((c) => (c.id === configId ? updated : c))
    gddRepository.saveConfigurations(next)
    state.configurations = next
    return { ok: true, configuration: updated }
  }

  /**
   * RF-07, CA-06: Elimina la configuración y sus ejecuciones simuladas asociadas.
   * Nota P-13: La eliminación de cultivos NO se implementa mientras P-13 esté abierta.
   */
  function deleteConfiguration(configId: string): boolean {
    const exists = state.configurations.some((c) => c.id === configId)
    if (!exists) return false

    const nextConfigs = state.configurations.filter((c) => c.id !== configId)
    const nextRuns = state.simulations.filter(
      (run) => run.configurationId !== configId
    )
    gddRepository.saveConfigurations(nextConfigs)
    gddRepository.saveSimulations(nextRuns)
    state.configurations = nextConfigs
    state.simulations = nextRuns
    return true
  }

  function generateAndSaveSimulation(
    configId: string,
    generatorParams: SyntheticGeneratorParams,
    calculationOptions: ProvisionalCalculationOptions
  ): SimulationRun {
    const config = getConfigurationById(configId)
    if (!config) {
      throw new Error('Configuración no encontrada para ejecutar simulación.')
    }

    const records = defaultTemperatureSource.generateSeries(
      config.startDate,
      generatorParams
    )

    const run: SimulationRun = {
      id: generateId('sim'),
      configurationId: configId,
      executedAt: new Date().toISOString(),
      origin: 'SIMULATED',
      generatorParams: { ...generatorParams },
      calculationOptions: { ...calculationOptions },
      records
    }

    const nextRuns = [
      ...state.simulations.filter((r) => r.configurationId !== configId),
      run
    ]
    gddRepository.saveSimulations(nextRuns)
    state.simulations = nextRuns
    return run
  }

  function saveManualSimulation(
    configId: string,
    records: SimulatedDailyRecord[],
    calculationOptions: ProvisionalCalculationOptions
  ): SimulationRun {
    const config = getConfigurationById(configId)
    if (!config) {
      throw new Error('Configuración no encontrada para guardar serie.')
    }

    const run: SimulationRun = {
      id: generateId('sim'),
      configurationId: configId,
      executedAt: new Date().toISOString(),
      origin: 'SIMULATED',
      generatorParams: {
        days: records.length,
        minTempRangeLow: 0,
        minTempRangeHigh: 0,
        diurnalAmplitudeMin: 0,
        diurnalAmplitudeMax: 0,
        seed: 0,
        generateHourly: false,
        hoursPerDay: 24
      },
      calculationOptions: { ...calculationOptions },
      records: records.map((r) => ({ ...r, origin: 'SIMULATED' }))
    }

    const nextRuns = [
      ...state.simulations.filter((r) => r.configurationId !== configId),
      run
    ]
    gddRepository.saveSimulations(nextRuns)
    state.simulations = nextRuns
    return run
  }

  function updateSimulationCalculationOptions(
    configId: string,
    calculationOptions: ProvisionalCalculationOptions
  ): SimulationRun | undefined {
    const latest = getLatestSimulationForConfig(configId)
    if (!latest) return undefined

    const updated: SimulationRun = {
      ...latest,
      calculationOptions: { ...calculationOptions }
    }
    const nextRuns = state.simulations.map((r) =>
      r.id === latest.id ? updated : r
    )
    gddRepository.saveSimulations(nextRuns)
    state.simulations = nextRuns
    return updated
  }

  function resetAllSessionData(): void {
    gddRepository.clearAll()
    state.crops = []
    state.configurations = []
    state.simulations = []
  }

  return {
    state: readonly(state),
    getCropById,
    getConfigurationsForCrop,
    getConfigurationById,
    getLatestSimulationForConfig,
    createCrop,
    updateCrop,
    createConfiguration,
    updateConfiguration,
    deleteConfiguration,
    generateAndSaveSimulation,
    saveManualSimulation,
    updateSimulationCalculationOptions,
    resetAllSessionData
  }
}
