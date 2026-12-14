<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Play,
  LineChart,
  AlertCircle,
  Sliders,
  ChevronRight
} from 'lucide-vue-next'
import { useGddStore } from '@/composables/useGddStore'
import ConfirmModal from '@/components/ConfirmModal.vue'
import PageBreadcrumb from '@/components/PageBreadcrumb.vue'
import EmptyStateCard from '@/components/EmptyStateCard.vue'
import type { CropConfiguration } from '@/domain/types'

const route = useRoute()
const {
  getCropById,
  getConfigurationsForCrop,
  getLatestSimulationForConfig,
  deleteConfiguration
} = useGddStore()

const cropId = computed(() =>
  typeof route.params.cropId === 'string' ? route.params.cropId : ''
)
const crop = computed(() => getCropById(cropId.value))
const configurations = computed(() =>
  crop.value ? getConfigurationsForCrop(crop.value.id) : []
)

const breadcrumbs = computed(() => [
  { label: 'Cultivos', to: '/cultivos' },
  { label: crop.value ? crop.value.name : 'Detalle de cultivo' }
])

const configPendingDelete = ref<CropConfiguration | null>(null)

function askDelete(config: CropConfiguration) {
  configPendingDelete.value = config
}

function confirmDelete() {
  if (configPendingDelete.value) {
    deleteConfiguration(configPendingDelete.value.id)
    configPendingDelete.value = null
  }
}

function cancelDelete() {
  configPendingDelete.value = null
}
</script>

<template>
  <section>
    <PageBreadcrumb :items="breadcrumbs" />

    <div v-if="!crop" class="card">
      <div class="alert alert-danger">
        <AlertCircle :size="18" />
        <div>
          <strong>Cultivo inexistente:</strong> El cultivo solicitado no existe
          o no está registrado.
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
      <div class="card">
        <div class="page-header" style="margin-bottom: 0">
          <div>
            <h1 class="page-title">{{ crop.name }}</h1>
            <p class="page-subtitle">
              <strong>Especie:</strong> <em>{{ crop.species }}</em>
              <template v-if="crop.variety">
                · <strong>Variedad/Cultivar:</strong> {{ crop.variety }}
              </template>
            </p>
            <p v-if="crop.description" class="crop-description">
              {{ crop.description }}
            </p>
          </div>
          <div class="actions-row">
            <router-link
              :to="`/cultivos/${crop.id}/editar`"
              class="btn btn-secondary"
            >
              <Pencil :size="15" />
              Editar cultivo
            </router-link>
            <router-link
              :to="`/cultivos/${crop.id}/configuraciones/nueva`"
              class="btn btn-primary"
            >
              <Plus :size="16" />
              Nueva configuración
            </router-link>
          </div>
        </div>
      </div>

      <div class="section-bar">
        <h2>Configuraciones de ciclo asociadas</h2>
        <span class="badge badge-neutral tabular-nums">
          {{ configurations.length }} registradas
        </span>
      </div>

      <EmptyStateCard
        v-if="configurations.length === 0"
        :icon="Sliders"
        step-badge="Paso 2 de 4 · Definir ciclo y umbrales"
        title="Este cultivo aún no tiene configuraciones"
        description="Crea una configuración de ciclo indicando fecha de inicio, temperatura base (Tbase), temperatura superior opcional y tus etapas fenológicas con umbrales GDD."
      >
        <template #actions>
          <router-link
            :to="`/cultivos/${crop.id}/configuraciones/nueva`"
            class="btn btn-primary"
          >
            <Plus :size="16" />
            Crear primera configuración
          </router-link>
        </template>
      </EmptyStateCard>

      <div v-else class="configs-grid">
        <article
          v-for="cfg in configurations"
          :key="cfg.id"
          class="config-card"
        >
          <!-- Banda 1: Título y estado -->
          <div class="config-top">
            <h3 class="config-name">{{ cfg.name }}</h3>
            <span
              v-if="getLatestSimulationForConfig(cfg.id)"
              class="badge badge-simulated"
            >
              Serie simulada lista
            </span>
            <span v-else class="badge badge-neutral">
              Sin serie generada
            </span>
          </div>

          <!-- Banda 2: Métricas térmicas y secuencia de etapas -->
          <div class="config-metrics tabular-nums">
            <div class="metric-pill">
              <span class="metric-label">Inicio</span>
              <strong class="metric-val">{{ cfg.startDate }}</strong>
            </div>
            <div class="metric-pill">
              <span class="metric-label">Tbase</span>
              <strong class="metric-val">{{ cfg.tBase }} °C</strong>
            </div>
            <div class="metric-pill">
              <span class="metric-label">Tsuperior</span>
              <strong class="metric-val">
                {{
                  cfg.tUpper !== null && cfg.tUpper !== undefined
                    ? `${cfg.tUpper} °C`
                    : 'Sin límite'
                }}
              </strong>
            </div>
            <div class="metric-pill">
              <span class="metric-label">Etapas</span>
              <strong class="metric-val">{{ cfg.stages.length }}</strong>
            </div>
          </div>

          <div class="stages-flow tabular-nums">
            <span class="stages-title">Umbrales:</span>
            <template v-for="(stage, sIdx) in cfg.stages" :key="stage.id">
              <ChevronRight
                v-if="sIdx > 0"
                :size="13"
                class="stage-arrow"
                aria-hidden="true"
              />
              <span class="stage-pill">
                {{ stage.order }}. {{ stage.name }}
                <span class="stage-pill-gdd">({{ stage.thresholdGdd }} GDD)</span>
              </span>
            </template>
          </div>

          <!-- Banda 3: Acciones -->
          <div class="actions-row config-actions">
            <router-link
              :to="`/cultivos/${crop.id}/configuraciones/${cfg.id}/simulacion`"
              class="btn btn-primary btn-sm"
            >
              <Play :size="14" />
              {{
                getLatestSimulationForConfig(cfg.id)
                  ? 'Simular / Editar serie'
                  : 'Generar temperaturas sintéticas'
              }}
            </router-link>

            <router-link
              v-if="getLatestSimulationForConfig(cfg.id)"
              :to="`/cultivos/${crop.id}/configuraciones/${cfg.id}/resultados`"
              class="btn btn-secondary btn-sm"
            >
              <LineChart :size="14" />
              Ver resultados GDD
            </router-link>

            <router-link
              :to="`/cultivos/${crop.id}/configuraciones/${cfg.id}/editar`"
              class="btn btn-secondary btn-sm"
            >
              <Pencil :size="14" />
              Editar
            </router-link>

            <button
              type="button"
              class="btn btn-danger btn-sm"
              @click="askDelete(cfg)"
            >
              <Trash2 :size="14" />
              Eliminar
            </button>
          </div>
        </article>
      </div>
    </template>

    <ConfirmModal
      :open="Boolean(configPendingDelete)"
      title="Eliminar configuración"
      :message="`¿Confirmas que deseas eliminar la configuración «${configPendingDelete?.name ?? ''}» y sus series simuladas asociadas? Esta acción no se puede deshacer.`"
      confirm-label="Sí, eliminar configuración"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </section>
</template>

<style scoped>
.crop-description {
  margin: 8px 0 0;
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.section-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 22px 0 12px;
}

.section-bar h2 {
  margin: 0;
  font-size: 1.1rem;
}

.configs-grid {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.config-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: border-color 180ms ease, box-shadow 180ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .config-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-sm);
  }
}

.config-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.config-name {
  margin: 0;
  font-size: 1.07rem;
  color: var(--text-primary);
}

.config-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}

.metric-pill {
  background: var(--bg-subtle);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.metric-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  font-weight: 700;
}

.metric-val {
  font-size: 0.91rem;
  color: var(--text-primary);
}

.stages-flow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  font-size: 0.82rem;
}

.stages-title {
  font-weight: 600;
  color: var(--text-secondary);
  margin-right: 4px;
}

.stage-arrow {
  color: var(--text-muted);
}

.stage-pill {
  background: var(--info-bg);
  color: var(--info-text);
  border: 1px solid #bae6fd;
  border-radius: 6px;
  padding: 3px 8px;
  font-weight: 600;
}

.stage-pill-gdd {
  font-weight: 500;
  opacity: 0.85;
}

.config-actions {
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}
</style>
