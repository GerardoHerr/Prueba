<script setup lang="ts">
import { computed } from 'vue'
import { Plus, FolderOpen, Pencil, Sprout, Info, Layers } from 'lucide-vue-next'
import { useGddStore } from '@/composables/useGddStore'
import EmptyStateCard from '@/components/EmptyStateCard.vue'

const { state, getConfigurationsForCrop } = useGddStore()

const cropsWithCounts = computed(() =>
  state.crops
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((crop) => ({
      crop,
      configsCount: getConfigurationsForCrop(crop.id).length
    }))
)
</script>

<template>
  <section>
    <div class="page-header">
      <div>
        <h1 class="page-title">Cultivos registrados</h1>
        <p class="page-subtitle">
          Administra tus cultivos y accede a sus configuraciones de ciclo térmico
          para simular GDD.
        </p>
      </div>
      <div class="actions-row">
        <router-link to="/cultivos/nuevo" class="btn btn-primary">
          <Plus :size="16" />
          Nuevo cultivo
        </router-link>
      </div>
    </div>

    <EmptyStateCard
      v-if="cropsWithCounts.length === 0"
      data-testid="empty-crops-state"
      :icon="Sprout"
      step-badge="Paso 1 de 4 · Inicio del flujo"
      title="No hay cultivos registrados todavía"
      description="Conforme a las reglas del piloto (RB-09 / RNF-04), el sistema inicia sin cultivos, configuraciones ni mediciones precargadas. Registra tu primer cultivo para definir parámetros térmicos y simular su acumulación."
    >
      <template #actions>
        <router-link to="/cultivos/nuevo" class="btn btn-primary">
          <Plus :size="16" />
          Registrar primer cultivo
        </router-link>
      </template>
    </EmptyStateCard>

    <template v-else>
      <div class="crops-grid">
        <article
          v-for="item in cropsWithCounts"
          :key="item.crop.id"
          class="crop-card"
        >
          <div class="crop-card-top">
            <div class="crop-identity">
              <h2 class="crop-name">{{ item.crop.name }}</h2>
              <div class="crop-species">{{ item.crop.species }}</div>
            </div>
            <span class="badge badge-neutral tabular-nums">
              <Layers :size="12" />
              {{ item.configsCount }}
              {{ item.configsCount === 1 ? 'config.' : 'configs.' }}
            </span>
          </div>

          <div v-if="item.crop.variety" class="crop-variety">
            Variedad / Cultivar: <strong>{{ item.crop.variety }}</strong>
          </div>

          <p v-if="item.crop.description" class="crop-desc">
            {{ item.crop.description }}
          </p>
          <p v-else class="crop-desc crop-desc-muted">
            Sin descripción adicional registrada.
          </p>

          <div class="crop-card-actions">
            <router-link
              :to="`/cultivos/${item.crop.id}`"
              class="btn btn-primary btn-sm"
            >
              <FolderOpen :size="14" />
              Abrir configuraciones
            </router-link>
            <router-link
              :to="`/cultivos/${item.crop.id}/editar`"
              class="btn btn-secondary btn-sm"
            >
              <Pencil :size="14" />
              Editar
            </router-link>
          </div>
        </article>
      </div>

      <div class="p13-note">
        <Info :size="15" />
        <span>
          Nota (P-13 pendiente): La eliminación de cultivos no está habilitada
          hasta definir la política para cultivos con configuraciones asociadas.
        </span>
      </div>
    </template>
  </section>
</template>

<style scoped>
.crops-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 14px;
}

.crop-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition:
    border-color 180ms ease,
    box-shadow 180ms ease,
    transform 180ms var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .crop-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-sm);
    transform: translateY(-1px);
  }
}

.crop-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.crop-identity {
  min-width: 0;
}

.crop-name {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.3;
}

.crop-species {
  margin-top: 2px;
  font-size: 0.85rem;
  color: var(--brand-accent);
  font-style: italic;
  font-weight: 500;
}

.crop-variety {
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.crop-desc {
  margin: 0;
  font-size: 0.85rem;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.crop-desc-muted {
  color: var(--text-muted);
}

.crop-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 12px;
  margin-top: auto;
  border-top: 1px solid var(--border-color);
}

.p13-note {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.81rem;
  color: var(--text-muted);
}
</style>
