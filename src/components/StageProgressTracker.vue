<script setup lang="ts">
import { computed } from 'vue'
import type { EstimatedStageStatus, PhenologicalStage } from '@/domain/types'
import { formatGdd } from '@/domain/gddCalculator'

const props = defineProps<{
  accumulatedGdd: number
  stages: PhenologicalStage[]
  currentStatus: EstimatedStageStatus
  inclusiveBoundary: boolean
  displayDecimals: number
}>()

const orderedStages = computed(() =>
  props.stages.slice().sort((a, b) => a.thresholdGdd - b.thresholdGdd)
)

function isReached(threshold: number): boolean {
  return props.inclusiveBoundary
    ? props.accumulatedGdd >= threshold
    : props.accumulatedGdd > threshold
}

/**
 * Calcula porcentaje hacia la siguiente etapa sin extrapolar etapas inexistentes.
 */
const nextStageProgress = computed(() => {
  if (orderedStages.value.length === 0) return null
  if (props.currentStatus.state === 'AFTER_LAST') return null
  if (props.currentStatus.nextThresholdGdd === undefined) return null

  const prevThreshold = props.currentStatus.thresholdGdd ?? 0
  const targetThreshold = props.currentStatus.nextThresholdGdd
  const span = targetThreshold - prevThreshold
  if (span <= 0) return 1

  const ratio = (props.accumulatedGdd - prevThreshold) / span
  return Math.max(0, Math.min(1, ratio))
})

const progressPercentText = computed(() => {
  if (nextStageProgress.value === null) return null
  return Math.round(nextStageProgress.value * 100)
})
</script>

<template>
  <div class="tracker-card">
    <div class="tracker-header">
      <div>
        <div class="tracker-title">
          Progreso orientativo por umbrales configurados
        </div>
        <div class="tracker-subtitle tabular-nums">
          <template v-if="currentStatus.state === 'NO_STAGES'">
            Sin umbrales configurados para evaluar progreso (P-02).
          </template>
          <template v-else-if="currentStatus.state === 'BEFORE_FIRST'">
            Acumulado por debajo del primer umbral
            (<strong>{{ currentStatus.nextStageName }}</strong>:
            {{ currentStatus.nextThresholdGdd }} GDD).
          </template>
          <template v-else-if="currentStatus.state === 'AFTER_LAST'">
            Último umbral alcanzado/superado
            (<strong>{{ currentStatus.stageName }}</strong>:
            {{ currentStatus.thresholdGdd }} GDD). Sin etapas posteriores definidas.
          </template>
          <template v-else>
            Etapa orientativa: <strong>{{ currentStatus.stageName }}</strong> ·
            Avance hacia <strong>{{ currentStatus.nextStageName }}</strong>
            ({{ currentStatus.nextThresholdGdd }} GDD).
          </template>
        </div>
      </div>

      <span class="badge badge-info tabular-nums">
        {{ formatGdd(accumulatedGdd, displayDecimals) }} GDD acumulados
      </span>
    </div>

    <div v-if="nextStageProgress !== null" class="progress-section">
      <div class="progress-labels tabular-nums">
        <span>
          Tramo actual:
          {{ currentStatus.thresholdGdd ?? 0 }} →
          {{ currentStatus.nextThresholdGdd }} GDD
        </span>
        <strong>{{ progressPercentText }}% del tramo</strong>
      </div>
      <div class="progress-track" role="progressbar" :aria-valuenow="progressPercentText ?? 0" aria-valuemin="0" aria-valuemax="100">
        <div
          class="progress-fill"
          :style="{ transform: `scaleX(${nextStageProgress})` }"
        />
      </div>
    </div>

    <div v-if="orderedStages.length > 0" class="stages-stepper">
      <div
        v-for="stage in orderedStages"
        :key="stage.id"
        class="stage-chip tabular-nums"
        :class="{
          reached: isReached(stage.thresholdGdd),
          current: currentStatus.stageId === stage.id
        }"
      >
        <span class="stage-dot" aria-hidden="true" />
        <span class="stage-chip-name">{{ stage.order }}. {{ stage.name }}</span>
        <span class="stage-chip-gdd">{{ stage.thresholdGdd }} GDD</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tracker-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.tracker-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.tracker-title {
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--text-primary);
}

.tracker-subtitle {
  margin-top: 2px;
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.progress-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.progress-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.progress-track {
  height: 8px;
  width: 100%;
  border-radius: 999px;
  background: var(--bg-subtle);
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.progress-fill {
  height: 100%;
  width: 100%;
  background: linear-gradient(90deg, #15803d, #0f766e);
  transform-origin: left center;
  transition: transform 280ms var(--ease-out);
}

.stages-stepper {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stage-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  background: var(--bg-subtle);
  font-size: 0.8rem;
  color: var(--text-secondary);
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    color 180ms ease;
}

.stage-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #94a3b8;
}

.stage-chip.reached {
  background: var(--success-bg);
  border-color: #86efac;
  color: var(--success-text);
}

.stage-chip.reached .stage-dot {
  background: #16a34a;
}

.stage-chip.current {
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 1px var(--brand-primary);
  font-weight: 600;
}

.stage-chip-gdd {
  opacity: 0.85;
  font-size: 0.76rem;
}
</style>
