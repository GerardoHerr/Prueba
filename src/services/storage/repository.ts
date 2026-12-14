import type {
  Crop,
  CropConfiguration,
  SimulationRun
} from '@/domain/types'

const STORAGE_KEYS = {
  CROPS: 'unl_gdd_crops_v1',
  CONFIGS: 'unl_gdd_configs_v1',
  SIMULATIONS: 'unl_gdd_simulations_v1'
} as const

export interface IGddRepository {
  getCrops(): Crop[]
  saveCrops(crops: Crop[]): void
  getConfigurations(): CropConfiguration[]
  saveConfigurations(configs: CropConfiguration[]): void
  getSimulations(): SimulationRun[]
  saveSimulations(runs: SimulationRun[]): void
  clearAll(): void
}

function readJsonArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function writeJsonArray<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
  } catch {
    throw new Error(
      'No se pudo guardar en el almacenamiento local del navegador. La operación no se completó.'
    )
  }
}

/**
 * RB-09, RNF-04, RF-15:
 * Persistencia local de sesión para el prototipo web (Opción A).
 * Comienza siempre vacío sin cultivos, configuraciones ni mediciones precargadas.
 * La persistencia definitiva en servidor/BD queda sujeta a P-04 y P-09.
 */
export class LocalStorageGddRepository implements IGddRepository {
  getCrops(): Crop[] {
    return readJsonArray<Crop>(STORAGE_KEYS.CROPS)
  }

  saveCrops(crops: Crop[]): void {
    writeJsonArray(STORAGE_KEYS.CROPS, crops)
  }

  getConfigurations(): CropConfiguration[] {
    return readJsonArray<CropConfiguration>(STORAGE_KEYS.CONFIGS)
  }

  saveConfigurations(configs: CropConfiguration[]): void {
    writeJsonArray(STORAGE_KEYS.CONFIGS, configs)
  }

  getSimulations(): SimulationRun[] {
    return readJsonArray<SimulationRun>(STORAGE_KEYS.SIMULATIONS)
  }

  saveSimulations(runs: SimulationRun[]): void {
    writeJsonArray(STORAGE_KEYS.SIMULATIONS, runs)
  }

  clearAll(): void {
    window.localStorage.removeItem(STORAGE_KEYS.CROPS)
    window.localStorage.removeItem(STORAGE_KEYS.CONFIGS)
    window.localStorage.removeItem(STORAGE_KEYS.SIMULATIONS)
  }
}

export const gddRepository = new LocalStorageGddRepository()
