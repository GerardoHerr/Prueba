<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ArrowUpDown,
  AlertCircle,
  Info
} from 'lucide-vue-next'
import { useGddStore } from '@/composables/useGddStore'
import { parseFiniteNumber, type StageInput } from '@/domain/validation'
import PageBreadcrumb from '@/components/PageBreadcrumb.vue'

const route = useRoute()
const router = useRouter()
const {
  getCropById,
  getConfigurationById,
  createConfiguration,
  updateConfiguration
} = useGddStore()

const cropId = computed(() =>
  typeof route.params.cropId === 'string' ? route.params.cropId : ''
)
const configId = computed(() =>
  typeof route.params.configId === 'string' ? route.params.configId : ''
)

const isEditing = computed(() => Boolean(configId.value))
const crop = computed(() => getCropById(cropId.value))
const existingConfig = computed(() =>
  isEditing.value ? getConfigurationById(configId.value) : undefined
)

const breadcrumbs = computed(() => [
  { label: 'Cultivos', to: '/cultivos' },
  {
    label: crop.value ? crop.value.name : 'Cultivo',
    to: crop.value ? `/cultivos/${crop.value.id}` : undefined
  },
  { label: isEditing.value ? 'Editar configuración' : 'Nueva configuración' }
])

const resourceMissing = computed(() => {
  if (!crop.value) return true
  if (isEditing.value && !existingConfig.value) return true
  if (
    isEditing.value &&
    existingConfig.value &&
    existingConfig.value.cropId !== crop.value.id
  ) {
    return true
  }
  return false
})

function newRowId(): string {
  return `stg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
}

const form = reactive<{
  name: string
  startDate: string
  tBase: string
  tUpper: string
  stages: StageInput[]
}>({
  name: existingConfig.value?.name ?? '',
  startDate: existingConfig.value?.startDate ?? '',
  tBase:
    existingConfig.value !== undefined ? String(existingConfig.value.tBase) : '',
  tUpper:
    existingConfig.value?.tUpper !== null &&
    existingConfig.value?.tUpper !== undefined
      ? String(existingConfig.value.tUpper)
      : '',
  stages:
    existingConfig.value?.stages.map((s) => ({
      id: s.id,
      name: s.name,
      thresholdGdd: String(s.thresholdGdd)
    })) ?? [{ id: newRowId(), name: '', thresholdGdd: '' }]
})

const fieldErrors = ref<Record<string, string>>({})
const stageErrors = ref<Record<string, { name?: string; thresholdGdd?: string }>>(
  {}
)
const generalError = ref('')

function addStageRow() {
  form.stages.push({ id: newRowId(), name: '', thresholdGdd: '' })
}

function removeStageRow(id: string) {
  form.stages = form.stages.filter((s) => s.id !== id)
}

function sortStagesByThreshold() {
  form.stages = form.stages.slice().sort((a, b) => {
    const na = parseFiniteNumber(a.thresholdGdd)
    const nb = parseFiniteNumber(b.thresholdGdd)
    if (na === null && nb === null) return 0
    if (na === null) return 1
    if (nb === null) return -1
    return na - nb
  })
}

function handleSubmit() {
  fieldErrors.value = {}
  stageErrors.value = {}
  generalError.value = ''

  const payload = {
    cropId: cropId.value,
    name: form.name,
    startDate: form.startDate,
    tBase: form.tBase,
    tUpper: form.tUpper.trim() === '' ? null : form.tUpper,
    stages: form.stages
  }

  const res = isEditing.value
    ? updateConfiguration(configId.value, payload)
    : createConfiguration(payload)

  if (!res.ok || !res.configuration) {
    fieldErrors.value = res.errors?.fields ?? {}
    stageErrors.value = res.errors?.stageErrors ?? {}
    generalError.value = res.errors?.general ?? ''
    return
  }

  router.push(`/cultivos/${cropId.value}`)
}
</script>

<template>
  <section>
    <PageBreadcrumb :items="breadcrumbs" />

    <div v-if="resourceMissing" class="card">
      <div class="alert alert-danger">
        <AlertCircle :size="18" />
        <div>
          <strong>Recurso no disponible:</strong> El cultivo o la configuración
          indicada no existe o no coincide con el cultivo seleccionado.
        </div>
      </div>
      <div style="margin-top: 16px">
        <router-link to="/cultivos" class="btn btn-secondary">
          <ArrowLeft :size="16" />
          Volver al listado de cultivos
        </router-link>
      </div>
    </div>

    <div v-else class="card form-card">
      <div class="page-header">
        <div>
          <h1 class="page-title">
            {{
              isEditing
                ? 'Editar configuración de ciclo'
                : 'Nueva configuración de ciclo'
            }}
          </h1>
          <p class="page-subtitle">
            Cultivo asociado: <strong>{{ crop?.name }}</strong> (<em>{{
              crop?.species
            }}</em>)
          </p>
        </div>
      </div>

      <div class="alert alert-info" style="margin-bottom: 18px">
        <Info :size="18" style="flex-shrink: 0; margin-top: 2px" />
        <div>
          <strong>Parámetros definidos por el usuario (RB-04):</strong> El
          sistema no sugiere ni valida agronómicamente temperaturas base, límites
          superiores ni umbrales fenológicos. Ingresa tus propios valores de
          referencia.
        </div>
      </div>

      <Transition name="field-msg">
        <div
          v-if="generalError"
          class="alert alert-danger"
          style="margin-bottom: 16px"
        >
          <AlertCircle :size="18" />
          <span>{{ generalError }}</span>
        </div>
      </Transition>

      <form novalidate @submit.prevent="handleSubmit">
        <div class="form-section-box">
          <h2 class="section-heading">1. Parámetros generales y térmicos</h2>

          <div class="form-grid">
            <div class="form-field">
              <label for="cfg-name">
                Nombre de configuración <span class="required-mark">*</span>
              </label>
              <input
                id="cfg-name"
                v-model="form.name"
                type="text"
                class="input"
                :class="{
                  'input-error': fieldErrors.name,
                  'input-valid': !fieldErrors.name && form.name.trim().length > 0
                }"
                placeholder="Ej. Ciclo experimental A - 2026"
              />
              <Transition name="field-msg">
                <span v-if="fieldErrors.name" class="field-error">
                  {{ fieldErrors.name }}
                </span>
              </Transition>
            </div>

            <div class="form-field">
              <label for="cfg-start">
                Fecha de inicio <span class="required-mark">*</span>
              </label>
              <input
                id="cfg-start"
                v-model="form.startDate"
                type="date"
                class="input tabular-nums"
                :class="{
                  'input-error': fieldErrors.startDate,
                  'input-valid': !fieldErrors.startDate && Boolean(form.startDate)
                }"
              />
              <Transition name="field-msg">
                <span v-if="fieldErrors.startDate" class="field-error">
                  {{ fieldErrors.startDate }}
                </span>
              </Transition>
            </div>

            <div class="form-field">
              <label for="cfg-tbase">
                Temperatura base (Tbase, °C) <span class="required-mark">*</span>
              </label>
              <input
                id="cfg-tbase"
                v-model="form.tBase"
                type="text"
                inputmode="decimal"
                class="input tabular-nums"
                :class="{
                  'input-error': fieldErrors.tBase,
                  'input-valid':
                    !fieldErrors.tBase && parseFiniteNumber(form.tBase) !== null
                }"
                placeholder="Ej. 10"
              />
              <Transition name="field-msg">
                <span v-if="fieldErrors.tBase" class="field-error">
                  {{ fieldErrors.tBase }}
                </span>
              </Transition>
            </div>

            <div class="form-field">
              <label for="cfg-tupper">
                Temperatura superior (Tsuperior, °C) — opcional
                <span class="badge badge-provisional">P-01</span>
              </label>
              <input
                id="cfg-tupper"
                v-model="form.tUpper"
                type="text"
                inputmode="decimal"
                class="input tabular-nums"
                :class="{ 'input-error': fieldErrors.tUpper }"
                placeholder="Opcional (si se usa, > Tbase)"
              />
              <Transition name="field-msg">
                <span v-if="fieldErrors.tUpper" class="field-error">
                  {{ fieldErrors.tUpper }}
                </span>
              </Transition>
              <span class="field-hint">
                Si queda vacía, no se aplica límite térmico superior (Sec. 11.4).
              </span>
            </div>
          </div>
        </div>

        <div class="form-section-box" style="margin-top: 18px">
          <div class="stages-header">
            <div>
              <h2 class="section-heading" style="margin-bottom: 2px">
                2. Etapas fenológicas y umbrales GDD
              </h2>
              <p class="field-hint" style="margin: 0">
                Regla provisional (P-02): umbrales numéricos ≥ 0, sin duplicados
                y en orden ascendente.
              </p>
            </div>
            <div class="actions-row">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                @click="sortStagesByThreshold"
              >
                <ArrowUpDown :size="14" />
                Ordenar por umbral
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                @click="addStageRow"
              >
                <Plus :size="14" />
                Agregar etapa
              </button>
            </div>
          </div>

          <Transition name="field-msg">
            <div
              v-if="fieldErrors.stages"
              class="alert alert-danger"
              style="margin-bottom: 12px"
            >
              <AlertCircle :size="16" />
              <span>{{ fieldErrors.stages }}</span>
            </div>
          </Transition>

          <TransitionGroup name="stage-list" tag="div" class="stages-list">
            <div
              v-for="(stage, index) in form.stages"
              :key="stage.id"
              class="stage-row"
            >
              <div class="stage-index tabular-nums">{{ index + 1 }}</div>

              <div class="form-field stage-name-col">
                <label :for="`stage-name-${stage.id}`">
                  Nombre de etapa <span class="required-mark">*</span>
                </label>
                <input
                  :id="`stage-name-${stage.id}`"
                  v-model="stage.name"
                  type="text"
                  class="input"
                  :class="{
                    'input-error': stageErrors[stage.id]?.name,
                    'input-valid':
                      !stageErrors[stage.id]?.name &&
                      stage.name.trim().length > 0
                  }"
                  placeholder="Ej. Emergencia, Floración..."
                />
                <Transition name="field-msg">
                  <span v-if="stageErrors[stage.id]?.name" class="field-error">
                    {{ stageErrors[stage.id]?.name }}
                  </span>
                </Transition>
              </div>

              <div class="form-field stage-threshold-col">
                <label :for="`stage-gdd-${stage.id}`">
                  Umbral acumulado (GDD) <span class="required-mark">*</span>
                </label>
                <input
                  :id="`stage-gdd-${stage.id}`"
                  v-model="stage.thresholdGdd"
                  type="text"
                  inputmode="decimal"
                  class="input tabular-nums"
                  :class="{
                    'input-error': stageErrors[stage.id]?.thresholdGdd,
                    'input-valid':
                      !stageErrors[stage.id]?.thresholdGdd &&
                      parseFiniteNumber(stage.thresholdGdd) !== null &&
                      (parseFiniteNumber(stage.thresholdGdd) ?? -1) >= 0
                  }"
                  placeholder="Ej. 120"
                />
                <Transition name="field-msg">
                  <span
                    v-if="stageErrors[stage.id]?.thresholdGdd"
                    class="field-error"
                  >
                    {{ stageErrors[stage.id]?.thresholdGdd }}
                  </span>
                </Transition>
              </div>

              <div class="stage-remove-col">
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  :disabled="form.stages.length <= 1"
                  :title="
                    form.stages.length <= 1
                      ? 'Se requiere al menos una etapa (RF-04 / P-02)'
                      : 'Quitar etapa'
                  "
                  @click="removeStageRow(stage.id)"
                >
                  <Trash2 :size="14" />
                </button>
              </div>
            </div>
          </TransitionGroup>
        </div>

        <div class="form-footer">
          <button type="submit" class="btn btn-primary">
            <Save :size="16" />
            {{ isEditing ? 'Guardar configuración' : 'Crear configuración' }}
          </button>
          <router-link :to="`/cultivos/${cropId}`" class="btn btn-secondary">
            Cancelar
          </router-link>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.form-card {
  max-width: 900px;
}

.form-section-box {
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
}

.section-heading {
  font-size: 1.02rem;
  margin: 0 0 12px;
  color: var(--text-primary);
}

.stages-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 14px;
}

.stages-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stage-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: #ffffff;
}

.stage-index {
  width: 28px;
  height: 28px;
  margin-top: 26px;
  border-radius: 50%;
  background: var(--bg-subtle);
  border: 1px solid var(--border-strong);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.81rem;
  color: var(--text-secondary);
}

.stage-name-col {
  flex: 2 1 220px;
}

.stage-threshold-col {
  flex: 1 1 160px;
}

.stage-remove-col {
  margin-top: 24px;
}

.form-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

/* Stage list animations (animate skill) */
.stage-list-enter-active {
  transition:
    opacity 200ms var(--ease-out),
    transform 200ms var(--ease-out);
}

.stage-list-leave-active {
  transition:
    opacity 150ms var(--ease-out),
    transform 150ms var(--ease-out);
}

.stage-list-move {
  transition: transform 220ms var(--ease-in-out);
}

.stage-list-enter-from,
.stage-list-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .stage-list-enter-from,
  .stage-list-leave-to {
    transform: none;
  }
}
</style>
