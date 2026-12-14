<script setup lang="ts">
import { computed } from 'vue'
import { AlertTriangle, Info, SlidersHorizontal } from 'lucide-vue-next'

const props = defineProps<{
  showSimulatedNotice?: boolean
  showOrientationNotice?: boolean
  showProvisionalNotice?: boolean
}>()

const activeCount = computed(
  () =>
    Number(Boolean(props.showSimulatedNotice)) +
    Number(Boolean(props.showOrientationNotice)) +
    Number(Boolean(props.showProvisionalNotice))
)
</script>

<template>
  <div
    v-if="activeCount > 0"
    class="notices-grid"
    :class="`cols-${Math.min(3, activeCount)}`"
  >
    <div v-if="showSimulatedNotice" class="notice-card notice-simulated">
      <div class="notice-head">
        <AlertTriangle :size="15" />
        <span>Datos simulados (RF-13 / RB-06)</span>
      </div>
      <p>
        Las temperaturas son sintéticas y generadas por software; no provienen
        de sensores ni estaciones meteorológicas reales.
      </p>
    </div>

    <div v-if="showOrientationNotice" class="notice-card notice-info">
      <div class="notice-head">
        <Info :size="15" />
        <span>Estimación orientativa (RF-14 / RB-08)</span>
      </div>
      <p>
        Basada en umbrales ingresados por el usuario sin validación agronómica.
        No sustituye observación de campo ni infiere rendimiento.
      </p>
    </div>

    <div v-if="showProvisionalNotice" class="notice-card notice-provisional">
      <div class="notice-head">
        <SlidersHorizontal :size="15" />
        <span>Regla provisional (P-01 / P-02 / P-03)</span>
      </div>
      <p>
        La fórmula definitiva (horario vs. diario mín/máx), Tsuperior, límites
        exactos, redondeo y cobertura mínima siguen sujetos a confirmación.
      </p>
    </div>
  </div>
</template>

<style scoped>
.notices-grid {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
}

.notices-grid.cols-1 {
  grid-template-columns: 1fr;
}

.notices-grid.cols-2 {
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
}

.notices-grid.cols-3 {
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
}

.notice-card {
  padding: 11px 13px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  font-size: 0.81rem;
  line-height: 1.45;
}

.notice-card p {
  margin: 4px 0 0;
}

.notice-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 0.82rem;
}

.notice-simulated {
  background: var(--sim-bg);
  border-color: #fde68a;
  color: var(--sim-text);
}

.notice-info {
  background: var(--info-bg);
  border-color: #bae6fd;
  color: var(--info-text);
}

.notice-provisional {
  background: var(--prov-bg);
  border-color: #c7d2fe;
  color: var(--prov-text);
}
</style>
