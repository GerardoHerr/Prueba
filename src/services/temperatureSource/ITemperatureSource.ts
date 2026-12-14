import type {
  SimulatedDailyRecord,
  SyntheticGeneratorParams
} from '@/domain/types'

/**
 * RB-10, RNF-08: Contrato desacoplado para fuentes de temperatura.
 * Permite reemplazar el generador sintético por otra fuente futura
 * sin modificar el motor de cálculo GDD ni la capa de presentación.
 */
export interface ITemperatureSource {
  readonly sourceId: string
  readonly originLabel: string
  generateSeries(
    startDate: string,
    params: SyntheticGeneratorParams
  ): SimulatedDailyRecord[]
}
