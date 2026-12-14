<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  Play,
  LineChart,
  AlertCircle,
  FlaskConical,
  Upload,
  CheckCircle2
} from 'lucide-vue-next'
import { useGddStore } from '@/composables/useGddStore'
import { DEFAULT_PROVISIONAL_OPTIONS } from '@/domain/gddCalculator'
import {
  parseFiniteNumber,
  validateGeneratorParams
} from '@/domain/validation'
import type {
  GddMethod,
  ProvisionalCalculationOptions,
  SimulatedDailyRecord,
  SyntheticGeneratorParams
} from '@/domain/types'
import { parseManualDailySeries } from '@/services/temperatureSource/syntheticTemperatureSource'
import SimulationDisclaimerBanner from '@/components/SimulationDisclaimerBanner.vue'
import PageBreadcrumb from '@/components/PageBreadcrumb.vue'

const route = useRoute()
const router = useRouter()
const {
  getCropById,
  getConfigurationById,
  getLatestSimulationForConfig,
  generateAndSaveSimulation,
  saveManualSimulation
} = useGddStore()

const cropId = computed(() =>
  typeof route.params.cropId === 'string' ? route.params.cropId : ''
)
const configId = computed(() =>
  typeof route.params.configId === 'string' ? route.params.configId : ''
)

const crop = computed(() => getCropById(cropId.value))
const config = computed(() => getConfigurationById(configId.value))
const existingRun = computed(() =>
  config.value ? getLatestSimulationForConfig(config.value.id) : undefined
)

const breadcrumbs = computed(() => [
  { label: 'Cultivos', to: '/cultivos' },
  {
    label: crop.value ? crop.value.name : 'Cultivo',
    to: crop.value ? `/cultivos/${crop.value.id}` : undefined
  },
  { label: config.value ? config.value.name : 'Configuración' },
  { label: 'Simulación térmica' }
])

const resourceMissing = computed(
  () => !crop.value || !config.value || config.value.cropId !== crop.value.id
)

const mode = ref<'generator' | 'manual'>('generator')

const genForm = reactive({
  days: existingRun.value?.generatorParams.days
    ? String(existingRun.value.generatorParams.days)
    : '',
  minTempRangeLow: existingRun.value
    ? String(existingRun.value.generatorParams.minTempRangeLow)
    : '',
  minTempRangeHigh: existingRun.value
    ? String(existingRun.value.generatorParams.minTempRangeHigh)
    : '',
  diurnalAmplitudeMin: existingRun.value
    ? String(existingRun.value.generatorParams.diurnalAmplitudeMin)
    : '',
  diurnalAmplitudeMax: existingRun.value
    ? String(existingRun.value.generatorParams.diurnalAmplitudeMax)
    : '',
  seed: existingRun.value?.generatorParams.seed
    ? String(existingRun.value.generatorParams.seed)
    : '',
  generateHourly: existingRun.value?.generatorParams.generateHourly ?? true,
  hoursPerDay: existingRun.value?.generatorParams.hoursPerDay
    ? String(existingRun.value.generatorParams.hoursPerDay)
    : '24'
})

const calcOptions = reactive<ProvisionalCalculationOptions>({
  ...(existingRun.value?.calculationOptions ?? DEFAULT_PROVISIONAL_OPTIONS)
})

const manualText = ref('')
const manualErrors = ref<string[]>([])
const formErrors = ref<Record<string, string>>({})
const statusMessage = ref('')

const previewRecords = computed<SimulatedDailyRecord[]>(
  () => existingRun.value?.records ?? []
)

function fillExperimentalSampleParams() {
  genForm.days = '30'
  genForm.minTempRangeLow = '11'
  genForm.minTempRangeHigh = '15'
  genForm.diurnalAmplitudeMin = '8'
  genForm.diurnalAmplitudeMax = '14'
  genForm.seed = '2026'
  genForm.generateHourly = true
  genForm.hoursPerDay = '24'
  formErrors.value = {}
}

function handleGenerate() {
  formErrors.value = {}
  statusMessage.value = ''

  const days = parseFiniteNumber(genForm.days)
  const low = parseFiniteNumber(genForm.minTempRangeLow)
  const high = parseFiniteNumber(genForm.minTempRangeHigh)
  const ampMin = parseFiniteNumber(genForm.diurnalAmplitudeMin)
  const ampMax = parseFiniteNumber(genForm.diurnalAmplitudeMax)
  const seed = parseFiniteNumber(genForm.seed)
  const hoursPerDay = parseFiniteNumber(genForm.hoursPerDay)

  const candidate: SyntheticGeneratorParams = {
    days: days ?? Number.NaN,
    minTempRangeLow: low ?? Number.NaN,
    minTempRangeHigh: high ?? Number.NaN,
    diurnalAmplitudeMin: ampMin ?? Number.NaN,
    diurnalAmplitudeMax: ampMax ?? Number.NaN,
    seed: seed ?? Number.NaN,
    generateHourly: genForm.generateHourly,
    hoursPerDay: genForm.generateHourly ? (hoursPerDay ?? Number.NaN) : 24
  }

  const errors = validateGeneratorParams(candidate)
  if (Object.keys(errors).length > 0) {
    formErrors.value = errors
    return
  }

  const methodToUse: GddMethod = genForm.generateHourly
    ? calcOptions.method
    : 'daily_minmax_alt'

  generateAndSaveSimulation(configId.value, candidate, {
    ...calcOptions,
    method: methodToUse
  })
  statusMessage.value =
    'Serie sintética generada y etiquetada como SIMULADO. Puedes revisar la vista previa o abrir resultados GDD.'
}

function handleManualImport() {
  manualErrors.value = []
  statusMessage.value = ''

  const { records, lineErrors } = parseManualDailySeries(manualText.value)
  if (lineErrors.length > 0) {
    manualErrors.value = lineErrors
    return
  }
  if (records.length === 0) {
    manualErrors.value = [
      'Ingresa al menos una fila con formato AAAA-MM-DD, Tmin, Tmax.'
    ]
    return
  }

  saveManualSimulation(configId.value, records, {
    ...calcOptions,
    method: 'daily_minmax_alt'
  })
  statusMessage.value =
    'Serie manual registrada como SIMULADO. Los registros inválidos (si existen) se conservaron marcados para inspección en resultados.'
}

function goToResults() {
  router.push(
    `/cultivos/${cropId.value}/configuraciones/${configId.value}/resultados`
  )
}
</script>

<template>
  <section>
    <PageBreadcrumb :items="breadcrumbs" />

    <div v-if="resourceMissing" class="card">
      <div class="alert alert-danger">
        <AlertCircle :size="18" />
        <div>
          <strong>Configuración inexistente:</strong> No se encontró la
          configuración solicitada para ejecutar la simulación.
        </div>
      </div>
      <div style="margin-top: 16px">
        <router-link to="/cultivos" class="btn btn-secondary">
          <ArrowLeft :size="16" />
          Volver al listado de cultivos
        </router-link>
      </div>
    </div>

    <template v-else>
      <div class="page-header">
        <div>
          <h1 class="page-title">Generación de temperaturas sintéticas</h1>
          <p class="page-subtitle tabular-nums">
            <strong>{{ crop?.name }}</strong> · Configuración:
            <strong>{{ config?.name }}</strong> · Inicio:
            <strong>{{ config?.startDate }}</strong> · Tbase:
            <strong>{{ config?.tBase }} °C</strong>
            <template
              v-if="config?.tUpper !== null && config?.tUpper !== undefined"
            >
              · Tsuperior: <strong>{{ config?.tUpper }} °C</strong>
            </template>
          </p>
        </div>

        <div class="actions-row">
          <router-link :to="`/cultivos/${cropId}`" class="btn btn-secondary">
            <ArrowLeft :size="16" />
            Volver al cultivo
          </router-link>
          <button
            v-if="previewRecords.length > 0"
            type="button"
            class="btn btn-primary"
            @click="goToResults"
          >
            <LineChart :size="16" />
            Calcular y ver resultados GDD
          </button>
        </div>
      </div>

      <SimulationDisclaimerBanner
        :show-simulated-notice="true"
        :show-provisional-notice="true"
      />

      <div class="card">
        <div class="mode-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'generator'"
            class="tab-btn"
            :class="{ active: mode === 'generator' }"
            @click="mode = 'generator'"
          >
            <FlaskConical :size="15" />
            Generador sintético con semilla (P-03 provisional)
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'manual'"
            class="tab-btn"
            :class="{ active: mode === 'manual' }"
            @click="mode = 'manual'"
          >
            <Upload :size="15" />
            Ingreso manual de serie sintética / casos límite
          </button>
        </div>

        <Transition name="notice-fade" mode="out-in">
          <form
            v-if="mode === 'generator'"
            key="mode-generator"
            novalidate
            @submit.prevent="handleGenerate"
          >
            <div class="panel-top-note">
              <span>
                Ingresa los parámetros de generación sintética (sin valores
                agronómicos oficiales predefinidos, RB-04).
              </span>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                @click="fillExperimentalSampleParams"
              >
                Cargar parámetros de prueba (no oficiales)
              </button>
            </div>

            <div class="form-grid">
              <div class="form-field">
                <label for="sim-days">
                  Duración (días)
                  <span class="badge badge-provisional">P-03</span>
                </label>
                <input
                  id="sim-days"
                  v-model="genForm.days"
                  type="text"
                  inputmode="numeric"
                  class="input tabular-nums"
                  :class="{ 'input-error': formErrors.days }"
                  placeholder="Ej. 30"
                />
                <Transition name="field-msg">
                  <span v-if="formErrors.days" class="field-error">
                    {{ formErrors.days }}
                  </span>
                </Transition>
              </div>

              <div class="form-field">
                <label for="sim-seed">
                  Semilla reproducible
                  <span class="badge badge-provisional">P-03</span>
                </label>
                <input
                  id="sim-seed"
                  v-model="genForm.seed"
                  type="text"
                  inputmode="numeric"
                  class="input tabular-nums"
                  :class="{ 'input-error': formErrors.seed }"
                  placeholder="Ej. 2026"
                />
                <Transition name="field-msg">
                  <span v-if="formErrors.seed" class="field-error">
                    {{ formErrors.seed }}
                  </span>
                </Transition>
              </div>

              <div class="form-field">
                <label for="sim-tmin-low">Tmin base inferior (°C)</label>
                <input
                  id="sim-tmin-low"
                  v-model="genForm.minTempRangeLow"
                  type="text"
                  inputmode="decimal"
                  class="input tabular-nums"
                  :class="{ 'input-error': formErrors.minTempRange }"
                  placeholder="Ej. 11"
                />
              </div>

              <div class="form-field">
                <label for="sim-tmin-high">Tmin base superior (°C)</label>
                <input
                  id="sim-tmin-high"
                  v-model="genForm.minTempRangeHigh"
                  type="text"
                  inputmode="decimal"
                  class="input tabular-nums"
                  :class="{ 'input-error': formErrors.minTempRange }"
                  placeholder="Ej. 15"
                />
                <Transition name="field-msg">
                  <span v-if="formErrors.minTempRange" class="field-error">
                    {{ formErrors.minTempRange }}
                  </span>
                </Transition>
              </div>

              <div class="form-field">
                <label for="sim-amp-min">Amplitud diaria mínima (°C)</label>
                <input
                  id="sim-amp-min"
                  v-model="genForm.diurnalAmplitudeMin"
                  type="text"
                  inputmode="decimal"
                  class="input tabular-nums"
                  :class="{ 'input-error': formErrors.amplitude }"
                  placeholder="Ej. 8"
                />
              </div>

              <div class="form-field">
                <label for="sim-amp-max">Amplitud diaria máxima (°C)</label>
                <input
                  id="sim-amp-max"
                  v-model="genForm.diurnalAmplitudeMax"
                  type="text"
                  inputmode="decimal"
                  class="input tabular-nums"
                  :class="{ 'input-error': formErrors.amplitude }"
                  placeholder="Ej. 14"
                />
                <Transition name="field-msg">
                  <span v-if="formErrors.amplitude" class="field-error">
                    {{ formErrors.amplitude }}
                  </span>
                </Transition>
              </div>
            </div>

            <div class="provisional-box">
              <div class="provisional-title">
                Opciones de cálculo provisionales
                <span class="badge badge-provisional">P-01 / RB-07</span>
              </div>
              <div class="form-grid">
                <div class="form-field">
                  <label>
                    <input
                      v-model="genForm.generateHourly"
                      type="checkbox"
                      style="margin-right: 6px"
                    />
                    Generar lecturas horarias sintéticas (para método Sec. 11.2)
                  </label>
                  <span class="field-hint">
                    Si se desmarca, solo se producen Tmin y Tmax diarias (método
                    Sec. 11.3 / RB-07).
                  </span>
                </div>

                <div v-if="genForm.generateHourly" class="form-field">
                  <label for="sim-hours">Horas generadas por día (1–24)</label>
                  <input
                    id="sim-hours"
                    v-model="genForm.hoursPerDay"
                    type="text"
                    inputmode="numeric"
                    class="input tabular-nums"
                    :class="{ 'input-error': formErrors.hoursPerDay }"
                  />
                  <Transition name="field-msg">
                    <span v-if="formErrors.hoursPerDay" class="field-error">
                      {{ formErrors.hoursPerDay }}
                    </span>
                  </Transition>
                </div>

                <div v-if="genForm.generateHourly" class="form-field">
                  <label for="sim-method">
                    Método GDD a aplicar (provisional P-01)
                  </label>
                  <select
                    id="sim-method"
                    v-model="calcOptions.method"
                    class="select"
                  >
                    <option value="hourly_primary">
                      Principal horario (Sec. 11.2) — Provisional P-01
                    </option>
                    <option value="daily_minmax_alt">
                      Alternativo diario Mín/Máx (Sec. 11.3 / RB-07) — Provisional P-01
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div class="actions-row" style="margin-top: 18px">
              <button type="submit" class="btn btn-primary">
                <Play :size="16" />
                Generar serie simulada
              </button>
              <button
                v-if="previewRecords.length > 0"
                type="button"
                class="btn btn-secondary"
                @click="goToResults"
              >
                <LineChart :size="16" />
                Ir a resultados GDD
              </button>
            </div>
          </form>

          <div v-else key="mode-manual">
            <p class="field-hint" style="margin-top: 0">
              Ingresa una fila por día en formato
              <code>AAAA-MM-DD, Tmin, Tmax</code>. Útil para probar series
              discontinuas o registros inválidos (por ejemplo
              <code>Tmin &gt; Tmax</code>, Sec. 12).
            </p>
            <textarea
              v-model="manualText"
              rows="6"
              class="textarea tabular-nums"
              placeholder="2026-12-01, 12.5, 24.0&#10;2026-12-02, 13.0, 25.5"
            />
            <Transition name="field-msg">
              <div
                v-if="manualErrors.length > 0"
                class="alert alert-danger"
                style="margin-top: 12px"
              >
                <AlertCircle :size="18" />
                <div>
                  <div v-for="err in manualErrors" :key="err">{{ err }}</div>
                </div>
              </div>
            </Transition>
            <div class="actions-row" style="margin-top: 14px">
              <button
                type="button"
                class="btn btn-primary"
                @click="handleManualImport"
              >
                <Upload :size="16" />
                Registrar serie manual como simulada
              </button>
            </div>
          </div>
        </Transition>

        <Transition name="notice-fade">
          <div
            v-if="statusMessage"
            class="alert alert-success"
            style="margin-top: 16px"
          >
            <CheckCircle2 :size="18" style="flex-shrink: 0; margin-top: 2px" />
            <span>{{ statusMessage }}</span>
          </div>
        </Transition>
      </div>

      <Transition name="notice-fade">
        <div v-if="previewRecords.length > 0" class="card">
          <div class="preview-header">
            <div>
              <h2 style="margin: 0; font-size: 1.05rem">
                Vista previa de serie generada ({{ previewRecords.length }} días)
              </h2>
              <p class="page-subtitle">
                Cada registro conserva su marca explícita de procedencia sintética.
              </p>
            </div>
            <button type="button" class="btn btn-primary" @click="goToResults">
              <LineChart :size="16" />
              Ver gráfica y resultados GDD
            </button>
          </div>

          <div class="table-wrap" style="margin-top: 12px; max-height: 360px">
            <table class="data-table tabular-nums">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tmin (°C)</th>
                  <th>Tmax (°C)</th>
                  <th>Lecturas horarias</th>
                  <th>Procedencia</th>
                  <th>Estado registro</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="rec in previewRecords" :key="rec.date">
                  <td>{{ rec.date }}</td>
                  <td>{{ Number.isFinite(rec.tMin) ? rec.tMin : 'NaN' }}</td>
                  <td>{{ Number.isFinite(rec.tMax) ? rec.tMax : 'NaN' }}</td>
                  <td>
                    {{
                      rec.hourlyReadings
                        ? `${rec.hourlyReadings.length}/24 h`
                        : 'Solo mín/máx'
                    }}
                  </td>
                  <td>
                    <span class="badge badge-simulated">SIMULADO</span>
                  </td>
                  <td>
                    <span v-if="rec.isValid" class="badge badge-success">
                      Válido
                    </span>
                    <span v-else class="badge badge-danger">
                      {{ rec.validationError || 'Inválido' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Transition>
    </template>
  </section>
</template>

<style scoped>
.mode-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  border: 1px solid var(--border-color);
  margin-bottom: 18px;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 13px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  font-family: inherit;
  transition:
    transform var(--dur-press) var(--ease-out),
    background-color 150ms ease,
    color 150ms ease,
    box-shadow 150ms ease;
}

.tab-btn:active {
  transform: scale(0.97);
}

.tab-btn.active {
  background: #ffffff;
  color: var(--brand-primary);
  border-color: var(--border-color);
  box-shadow: var(--shadow-xs);
}

.panel-top-note {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  font-size: 0.86rem;
  color: var(--text-secondary);
}

.provisional-box {
  margin-top: 18px;
  padding: 14px;
  border-radius: var(--radius-sm);
  background: var(--prov-bg);
  border: 1px solid #c7d2fe;
}

.provisional-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--prov-text);
  margin-bottom: 10px;
}

.preview-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
</style>
