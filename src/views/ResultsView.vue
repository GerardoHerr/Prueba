<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Play, AlertCircle, SlidersHorizontal } from 'lucide-vue-next'
import { useGddStore } from '@/composables/useGddStore'
import {
  calculateGddSeries,
  DEFAULT_PROVISIONAL_OPTIONS,
  formatGdd
} from '@/domain/gddCalculator'
import type { ProvisionalCalculationOptions } from '@/domain/types'
import SimulationDisclaimerBanner from '@/components/SimulationDisclaimerBanner.vue'
import GddAccumulationChart from '@/components/GddAccumulationChart.vue'
import StageProgressTracker from '@/components/StageProgressTracker.vue'
import PageBreadcrumb from '@/components/PageBreadcrumb.vue'
import EmptyStateCard from '@/components/EmptyStateCard.vue'

const route = useRoute()
const {
  getCropById,
  getConfigurationById,
  getLatestSimulationForConfig,
  updateSimulationCalculationOptions
} = useGddStore()

const cropId = computed(() =>
  typeof route.params.cropId === 'string' ? route.params.cropId : ''
)
const configId = computed(() =>
  typeof route.params.configId === 'string' ? route.params.configId : ''
)

const crop = computed(() => getCropById(cropId.value))
const config = computed(() => getConfigurationById(configId.value))
const simulation = computed(() =>
  config.value ? getLatestSimulationForConfig(config.value.id) : undefined
)

const breadcrumbs = computed(() => [
  { label: 'Cultivos', to: '/cultivos' },
  {
    label: crop.value ? crop.value.name : 'Cultivo',
    to: crop.value ? `/cultivos/${crop.value.id}` : undefined
  },
  { label: config.value ? config.value.name : 'Configuración' },
  { label: 'Resultados GDD' }
])

const resourceMissing = computed(
  () => !crop.value || !config.value || config.value.cropId !== crop.value.id
)

const provisionalOptions = reactive<ProvisionalCalculationOptions>({
  ...(simulation.value?.calculationOptions ?? DEFAULT_PROVISIONAL_OPTIONS)
})

watch(
  provisionalOptions,
  (next) => {
    if (simulation.value) {
      updateSimulationCalculationOptions(configId.value, { ...next })
    }
  },
  { deep: true }
)

const calculation = computed(() => {
  if (!config.value || !simulation.value) return null
  return calculateGddSeries(
    config.value,
    simulation.value.records,
    provisionalOptions
  )
})

function methodLabel(method: string): string {
  if (method === 'hourly_primary') return 'Horario principal (Sec. 11.2)'
  if (method === 'daily_minmax_alt') return 'Mín/Máx diario alt. (Sec. 11.3)'
  return 'Omitido'
}
</script>

<template>
  <section>
    <PageBreadcrumb :items="breadcrumbs" />

    <div v-if="resourceMissing" class="card">
      <div class="alert alert-danger">
        <AlertCircle :size="18" />
        <div>
          <strong>Configuración inexistente:</strong> El recurso solicitado no
          existe. Se evitó ejecutar el cálculo (Sec. 12).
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
          <h1 class="page-title">Resultados GDD y estimación fenológica</h1>
          <p class="page-subtitle tabular-nums">
            Cultivo: <strong>{{ crop?.name }}</strong> (<em>{{ crop?.species }}</em>) ·
            Configuración: <strong>{{ config?.name }}</strong> · Inicio:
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
          <router-link
            :to="`/cultivos/${cropId}/configuraciones/${configId}/simulacion`"
            class="btn btn-primary"
          >
            <Play :size="15" />
            Ajustar / Nueva simulación
          </router-link>
        </div>
      </div>

      <SimulationDisclaimerBanner
        :show-simulated-notice="true"
        :show-orientation-notice="true"
        :show-provisional-notice="true"
      />

      <EmptyStateCard
        v-if="!simulation || !calculation"
        :icon="Play"
        step-badge="Paso 3 de 4 · Generar serie térmica"
        title="No hay una serie de temperaturas simuladas para esta configuración"
        description="Genera o carga una serie de temperaturas sintéticas para calcular los GDD diarios, acumulados y visualizar la etapa fenológica orientativa."
      >
        <template #actions>
          <router-link
            :to="`/cultivos/${cropId}/configuraciones/${configId}/simulacion`"
            class="btn btn-primary"
          >
            <Play :size="16" />
            Ir a generación de temperaturas
          </router-link>
        </template>
      </EmptyStateCard>

      <template v-else>
        <div
          v-if="config && config.stages.length === 0"
          class="alert alert-danger"
          style="margin-bottom: 16px"
        >
          <AlertCircle :size="18" />
          <div>
            <strong>Sin etapas configuradas (Sec. 12 / P-02):</strong> Faltan
            umbrales fenológicos para estimar la etapa.
          </div>
        </div>

        <div
          v-if="
            calculation.summary.hasDiscontinuities ||
            calculation.summary.skippedDays > 0 ||
            calculation.summary.incompleteDays > 0
          "
          class="alert alert-simulated"
          style="margin-bottom: 16px"
        >
          <AlertCircle :size="18" />
          <div>
            <strong>Cobertura parcial de serie (Sec. 11.4 / Sec. 12):</strong>
            <span v-if="calculation.summary.hasDiscontinuities">
              Se detectaron fechas discontinuas.
            </span>
            <span v-if="calculation.summary.skippedDays > 0">
              {{ calculation.summary.skippedDays }} día(s) inválido(s) omitido(s).
            </span>
            <span v-if="calculation.summary.incompleteDays > 0">
              {{ calculation.summary.incompleteDays }} día(s) con cobertura
              horaria menor al mínimo provisional.
            </span>
            No se presenta la acumulación como completa sin advertir la cobertura.
          </div>
        </div>

        <div class="kpi-grid tabular-nums">
          <div class="kpi-card">
            <div class="kpi-label">Etapa estimada (orientativa)</div>
            <div class="kpi-value" style="font-size: 1.06rem">
              {{ calculation.summary.finalStage.label }}
            </div>
            <div class="kpi-meta">
              <template v-if="calculation.summary.finalStage.nextStageName">
                Siguiente umbral: {{ calculation.summary.finalStage.nextStageName }}
                ({{ calculation.summary.finalStage.nextThresholdGdd }} GDD)
              </template>
              <template v-else>
                Sin umbral posterior definido (P-02)
              </template>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-label">GDD acumulado total</div>
            <div class="kpi-value">
              {{
                formatGdd(
                  calculation.summary.totalAccumulatedGdd,
                  provisionalOptions.displayDecimals
                )
              }}
              GDD
            </div>
            <div class="kpi-meta">
              Unidad provisional: °C·día · Procedencia:
              <strong>Simulado</strong>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-label">Método aplicado (P-01)</div>
            <div class="kpi-value" style="font-size: 1.02rem">
              {{ methodLabel(calculation.summary.methodConfigured) }}
            </div>
            <div class="kpi-meta">
              {{
                calculation.summary.hasFallbackDays
                  ? 'Con días en método alternativo mín/máx'
                  : 'Aplicado de forma uniforme por día'
              }}
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-label">Cobertura de datos</div>
            <div class="kpi-value">
              {{ calculation.summary.validDays }} /
              {{ calculation.summary.totalDays }} días
            </div>
            <div class="kpi-meta">
              {{ calculation.summary.skippedDays }} omitidos ·
              {{ calculation.summary.incompleteDays }} parciales/fallback
            </div>
          </div>
        </div>

        <div class="card">
          <StageProgressTracker
            :accumulated-gdd="calculation.summary.totalAccumulatedGdd"
            :stages="config?.stages ?? []"
            :current-status="calculation.summary.finalStage"
            :inclusive-boundary="provisionalOptions.inclusiveThresholdBoundary"
            :display-decimals="provisionalOptions.displayDecimals"
          />
        </div>

        <div class="card provisional-controls">
          <div class="controls-title">
            <SlidersHorizontal :size="16" />
            <span>Parámetros de contraste bajo regla provisional (P-01 / P-02)</span>
            <span class="badge badge-provisional">PROVISIONAL</span>
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label for="res-method">Regla de cálculo (P-01 / RB-07)</label>
              <select
                id="res-method"
                v-model="provisionalOptions.method"
                class="select"
              >
                <option value="hourly_primary">
                  Método horario principal (Sec. 11.2)
                </option>
                <option value="daily_minmax_alt">
                  Método alternativo diario Mín/Máx (Sec. 11.3)
                </option>
              </select>
            </div>

            <div class="form-field">
              <label for="res-boundary">Límite exacto de umbral (P-02)</label>
              <select
                id="res-boundary"
                v-model="provisionalOptions.inclusiveThresholdBoundary"
                class="select"
              >
                <option :value="true">Inclusivo (acumulado ≥ umbral)</option>
                <option :value="false">Estricto (acumulado &gt; umbral)</option>
              </select>
            </div>

            <div class="form-field">
              <label for="res-start">Día inicial de acumulación (Sec. 11.5)</label>
              <select
                id="res-start"
                v-model="provisionalOptions.includeStartDate"
                class="select"
              >
                <option :value="true">Incluir fecha de inicio</option>
                <option :value="false">Comenzar día siguiente</option>
              </select>
            </div>

            <div class="form-field">
              <label for="res-decimals">Redondeo visible (P-01)</label>
              <select
                id="res-decimals"
                v-model.number="provisionalOptions.displayDecimals"
                class="select"
              >
                <option :value="1">1 decimal</option>
                <option :value="2">2 decimales</option>
                <option :value="3">3 decimales</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card">
          <GddAccumulationChart
            :daily-results="calculation.dailyResults"
            :stages="config?.stages ?? []"
            :display-decimals="provisionalOptions.displayDecimals"
            :inclusive-boundary="provisionalOptions.inclusiveThresholdBoundary"
          />
        </div>

        <div class="card">
          <div class="table-header">
            <h2 style="margin: 0; font-size: 1.05rem">
              Detalle diario de acumulación térmica
            </h2>
            <span class="badge badge-simulated">DATOS SIMULADOS</span>
          </div>

          <div class="table-wrap" style="margin-top: 12px">
            <table class="data-table tabular-nums">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tmin (°C)</th>
                  <th>Tmax (°C)</th>
                  <th>Método aplicado</th>
                  <th>Cobertura</th>
                  <th>GDD diario</th>
                  <th>GDD acumulado</th>
                  <th>Etapa orientativa</th>
                  <th>Origen</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in calculation.dailyResults" :key="row.date">
                  <td>{{ row.date }}</td>
                  <td>{{ row.tMin !== null ? row.tMin : '—' }}</td>
                  <td>{{ row.tMax !== null ? row.tMax : '—' }}</td>
                  <td>{{ methodLabel(row.methodApplied) }}</td>
                  <td>
                    {{ row.coverageLabel }}
                    <div v-if="row.warning" class="row-warning">
                      {{ row.warning }}
                    </div>
                  </td>
                  <td>
                    {{ formatGdd(row.dailyGdd, provisionalOptions.displayDecimals) }}
                  </td>
                  <td>
                    <strong>
                      {{
                        formatGdd(
                          row.accumulatedGdd,
                          provisionalOptions.displayDecimals
                        )
                      }}
                    </strong>
                  </td>
                  <td>{{ row.estimatedStage.label }}</td>
                  <td>
                    <span class="badge badge-simulated">SIMULADO</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.provisional-controls {
  background: #f8faff;
  border-color: #c7d2fe;
}

.controls-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 0.91rem;
  color: var(--prov-text);
  margin-bottom: 12px;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.row-warning {
  font-size: 0.76rem;
  color: #b45309;
  margin-top: 2px;
}
</style>
