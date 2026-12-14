<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Save, AlertCircle } from 'lucide-vue-next'
import { useGddStore } from '@/composables/useGddStore'
import PageBreadcrumb from '@/components/PageBreadcrumb.vue'

const route = useRoute()
const router = useRouter()
const { getCropById, createCrop, updateCrop } = useGddStore()

const cropId = computed(() =>
  typeof route.params.cropId === 'string' ? route.params.cropId : ''
)
const isEditing = computed(() => Boolean(cropId.value))
const existingCrop = computed(() =>
  isEditing.value ? getCropById(cropId.value) : undefined
)

const breadcrumbs = computed(() => [
  { label: 'Cultivos', to: '/cultivos' },
  ...(isEditing.value && existingCrop.value
    ? [{ label: existingCrop.value.name, to: `/cultivos/${existingCrop.value.id}` }]
    : []),
  { label: isEditing.value ? 'Editar cultivo' : 'Nuevo cultivo' }
])

const form = reactive({
  name: existingCrop.value?.name ?? '',
  species: existingCrop.value?.species ?? '',
  variety: existingCrop.value?.variety ?? '',
  description: existingCrop.value?.description ?? ''
})

const fieldErrors = ref<Record<string, string>>({})
const generalError = ref<string>('')

function handleSubmit() {
  fieldErrors.value = {}
  generalError.value = ''

  const result = isEditing.value
    ? updateCrop(cropId.value, form)
    : createCrop(form)

  if (!result.ok || !result.crop) {
    fieldErrors.value = result.errors?.fields ?? {}
    generalError.value = result.errors?.general ?? ''
    return
  }

  router.push(`/cultivos/${result.crop.id}`)
}
</script>

<template>
  <section>
    <PageBreadcrumb :items="breadcrumbs" />

    <div v-if="isEditing && !existingCrop" class="card">
      <div class="alert alert-danger">
        <AlertCircle :size="18" />
        <div>
          <strong>Cultivo no encontrado:</strong> El registro solicitado no
          existe o ya no está disponible.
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
            {{ isEditing ? 'Editar cultivo' : 'Registrar nuevo cultivo' }}
          </h1>
          <p class="page-subtitle">
            Define la especie vegetal base. Los campos obligatorios están
            marcados con (*).
          </p>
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
        <div class="form-grid">
          <div class="form-field">
            <label for="crop-name">
              Nombre común <span class="required-mark">*</span>
            </label>
            <input
              id="crop-name"
              v-model="form.name"
              type="text"
              class="input"
              :class="{
                'input-error': fieldErrors.name,
                'input-valid': !fieldErrors.name && form.name.trim().length > 0
              }"
              placeholder="Ej. Maíz amarillo duro"
            />
            <Transition name="field-msg">
              <span v-if="fieldErrors.name" class="field-error">
                {{ fieldErrors.name }}
              </span>
            </Transition>
          </div>

          <div class="form-field">
            <label for="crop-species">
              Tipo / Especie <span class="required-mark">*</span>
            </label>
            <input
              id="crop-species"
              v-model="form.species"
              type="text"
              class="input"
              :class="{
                'input-error': fieldErrors.species,
                'input-valid':
                  !fieldErrors.species && form.species.trim().length > 0
              }"
              placeholder="Ej. Zea mays"
            />
            <Transition name="field-msg">
              <span v-if="fieldErrors.species" class="field-error">
                {{ fieldErrors.species }}
              </span>
            </Transition>
          </div>

          <div class="form-field">
            <label for="crop-variety">Variedad / Cultivar (opcional)</label>
            <input
              id="crop-variety"
              v-model="form.variety"
              type="text"
              class="input"
              placeholder="Ej. INIAP-101"
            />
          </div>
        </div>

        <div class="form-field" style="margin-top: 16px">
          <label for="crop-description">Descripción (opcional)</label>
          <textarea
            id="crop-description"
            v-model="form.description"
            rows="3"
            class="textarea"
            placeholder="Notas académicas o contexto experimental del cultivo"
          />
        </div>

        <div class="form-footer">
          <button type="submit" class="btn btn-primary">
            <Save :size="16" />
            {{ isEditing ? 'Guardar cambios' : 'Guardar cultivo' }}
          </button>
          <router-link
            :to="isEditing && existingCrop ? `/cultivos/${existingCrop.id}` : '/cultivos'"
            class="btn btn-secondary"
          >
            Cancelar
          </router-link>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.form-card {
  max-width: 780px;
}

.form-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}
</style>
