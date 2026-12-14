<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GddDailyResult, PhenologicalStage } from '@/domain/types'
import { formatGdd } from '@/domain/gddCalculator'

const props = defineProps<{
  dailyResults: GddDailyResult[]
  stages: PhenologicalStage[]
  displayDecimals: number
  inclusiveBoundary: boolean
}>()

const hoveredIndex = ref<number | null>(null)

const width = 820
const height = 350
const pad = { top: 28, right: 24, bottom: 52, left: 64 }
const plotW = width - pad.left - pad.right
const plotH = height - pad.top - pad.bottom

const orderedStages = computed(() =>
  props.stages.slice().sort((a, b) => a.thresholdGdd - b.thresholdGdd)
)

const maxValue = computed(() => {
  const maxAcc = props.dailyResults.reduce(
    (m, d) => Math.max(m, d.accumulatedGdd),
    0
  )
  const maxStage = orderedStages.value.reduce(
    (m, s) => Math.max(m, s.thresholdGdd),
    0
  )
  const rawMax = Math.max(maxAcc, maxStage, 10)
  return Math.ceil((rawMax * 1.14) / 10) * 10
})

function xForIndex(idx: number): number {
  const count = props.dailyResults.length
  if (count <= 1) return pad.left + plotW / 2
  return pad.left + (idx / (count - 1)) * plotW
}

function yForValue(val: number): number {
  const ratio = Math.min(1, Math.max(0, val / maxValue.value))
  return pad.top + plotH - ratio * plotH
}

const yTicks = computed(() => {
  const steps = 5
  const ticks: number[] = []
  for (let i = 0; i <= steps; i++) {
    ticks.push(Math.round((maxValue.value / steps) * i))
  }
  return ticks
})

const xTickIndices = computed(() => {
  const n = props.dailyResults.length
  if (n === 0) return []
  if (n <= 6) return Array.from({ length: n }, (_, i) => i)
  const indices = new Set<number>([0, n - 1])
  const step = Math.max(1, Math.floor((n - 1) / 5))
  for (let i = step; i < n - 1; i += step) {
    indices.add(i)
  }
  return Array.from(indices).sort((a, b) => a - b)
})

const linePath = computed(() => {
  if (props.dailyResults.length === 0) return ''
  return props.dailyResults
    .map((d, i) => {
      const cmd = i === 0 ? 'M' : 'L'
      return `${cmd} ${xForIndex(i).toFixed(1)} ${yForValue(d.accumulatedGdd).toFixed(1)}`
    })
    .join(' ')
})

const areaPath = computed(() => {
  if (props.dailyResults.length === 0) return ''
  const firstX = xForIndex(0).toFixed(1)
  const lastX = xForIndex(props.dailyResults.length - 1).toFixed(1)
  const baseY = (pad.top + plotH).toFixed(1)
  return `${linePath.value} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`
})

const stageCrossingMarkers = computed(() => {
  const markers: Array<{
    stageName: string
    thresholdGdd: number
    date: string
    index: number
  }> = []

  const meets = (acc: number, threshold: number) =>
    props.inclusiveBoundary ? acc >= threshold : acc > threshold

  for (const stage of orderedStages.value) {
    const idx = props.dailyResults.findIndex((d) =>
      meets(d.accumulatedGdd, stage.thresholdGdd)
    )
    if (idx !== -1) {
      markers.push({
        stageName: stage.name,
        thresholdGdd: stage.thresholdGdd,
        date: props.dailyResults[idx].date,
        index: idx
      })
    }
  }
  return markers
})

const stageColors = ['#b45309', '#0369a1', '#7c3aed', '#be123c', '#0f766e']

function colorForStage(idx: number): string {
  return stageColors[idx % stageColors.length]
}

/**
 * Alterna posición horizontal de etiquetas cuando dos umbrales están verticalmente cercanos.
 */
const stageLayouts = computed(() => {
  return orderedStages.value.map((stage, idx) => {
    const y = yForValue(stage.thresholdGdd)
    const prevY = idx > 0 ? yForValue(orderedStages.value[idx - 1].thresholdGdd) : -999
    const nearPrev = Math.abs(y - prevY) < 22
    const alignRight = nearPrev && idx % 2 === 1
    const labelText = `${stage.name} (${stage.thresholdGdd} GDD)`
    const boxWidth = Math.min(270, labelText.length * 6.6 + 18)
    const xBox = alignRight ? width - pad.right - boxWidth - 4 : pad.left + 6
    return {
      stage,
      idx,
      y,
      color: colorForStage(idx),
      labelText,
      boxWidth,
      xBox
    }
  })
})

const hoveredItem = computed(() => {
  if (hoveredIndex.value === null) return null
  return props.dailyResults[hoveredIndex.value] ?? null
})
</script>

<template>
  <div class="chart-wrapper">
    <div class="chart-header">
      <div>
        <h3 class="chart-title">Evolución de GDD acumulados vs. umbrales</h3>
        <p class="chart-caption">
          Unidad: GDD (°C·día, provisional P-01) · Serie marcada como
          <strong>simulada</strong>
        </p>
      </div>
      <span class="badge badge-simulated">DATOS SIMULADOS</span>
    </div>

    <div v-if="dailyResults.length === 0" class="chart-empty">
      No hay registros diarios en el rango seleccionado para graficar.
    </div>

    <div v-else class="svg-scroll">
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        class="gdd-svg"
        role="img"
        aria-label="Gráfica de acumulación térmica GDD y umbrales fenológicos"
      >
        <defs>
          <linearGradient id="gddAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#15803d" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#15803d" stop-opacity="0.01" />
          </linearGradient>
        </defs>

        <!-- Rejilla horizontal y eje Y -->
        <g v-for="tick in yTicks" :key="`y-${tick}`">
          <line
            :x1="pad.left"
            :x2="width - pad.right"
            :y1="yForValue(tick)"
            :y2="yForValue(tick)"
            stroke="#e2e8f0"
            stroke-width="1"
          />
          <text
            :x="pad.left - 10"
            :y="yForValue(tick) + 4"
            text-anchor="end"
            class="axis-text tabular-nums"
          >
            {{ tick }}
          </text>
        </g>

        <text
          :x="16"
          :y="pad.top + plotH / 2"
          text-anchor="middle"
          :transform="`rotate(-90 16 ${pad.top + plotH / 2})`"
          class="axis-label"
        >
          GDD acumulados
        </text>

        <!-- Líneas de umbrales fenológicos -->
        <g v-for="item in stageLayouts" :key="item.stage.id">
          <line
            :x1="pad.left"
            :x2="width - pad.right"
            :y1="item.y"
            :y2="item.y"
            :stroke="item.color"
            stroke-width="1.5"
            stroke-dasharray="6 4"
          />
          <rect
            :x="item.xBox"
            :y="item.y - 19"
            :width="item.boxWidth"
            height="17"
            rx="4"
            fill="rgba(255,255,255,0.94)"
            :stroke="item.color"
            stroke-opacity="0.25"
          />
          <text
            :x="item.xBox + 8"
            :y="item.y - 7"
            :fill="item.color"
            class="threshold-label tabular-nums"
          >
            {{ item.labelText }}
          </text>
        </g>

        <!-- Área y curva acumulada con entrada sutil -->
        <g class="series-group">
          <path :d="areaPath" fill="url(#gddAreaGrad)" />
          <path
            :d="linePath"
            fill="none"
            stroke="#14532d"
            stroke-width="2.5"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        </g>

        <!-- Línea guía vertical (crosshair) al inspeccionar -->
        <line
          v-if="hoveredIndex !== null"
          :x1="xForIndex(hoveredIndex)"
          :x2="xForIndex(hoveredIndex)"
          :y1="pad.top"
          :y2="pad.top + plotH"
          stroke="#64748b"
          stroke-width="1"
          stroke-dasharray="3 3"
        />

        <!-- Marcadores de cruce de umbral -->
        <g
          v-for="marker in stageCrossingMarkers"
          :key="`cross-${marker.stageName}`"
        >
          <circle
            :cx="xForIndex(marker.index)"
            :cy="yForValue(dailyResults[marker.index].accumulatedGdd)"
            r="6"
            fill="#f59e0b"
            stroke="#ffffff"
            stroke-width="2"
          />
        </g>

        <!-- Puntos interactivos y columnas de captura amplia -->
        <g v-for="(day, idx) in dailyResults" :key="day.date">
          <circle
            :cx="xForIndex(idx)"
            :cy="yForValue(day.accumulatedGdd)"
            :r="hoveredIndex === idx ? 5.5 : 2.8"
            :fill="day.methodApplied === 'skipped' ? '#dc2626' : '#14532d'"
            :stroke="hoveredIndex === idx ? '#ffffff' : 'none'"
            stroke-width="1.5"
          />
          <rect
            :x="xForIndex(idx) - Math.max(8, plotW / (dailyResults.length * 2))"
            :y="pad.top"
            :width="Math.max(16, plotW / Math.max(1, dailyResults.length))"
            :height="plotH"
            fill="transparent"
            class="hover-band"
            @mouseenter="hoveredIndex = idx"
            @mouseleave="hoveredIndex = null"
          />
        </g>

        <!-- Eje X fechas -->
        <line
          :x1="pad.left"
          :x2="width - pad.right"
          :y1="pad.top + plotH"
          :y2="pad.top + plotH"
          stroke="#94a3b8"
          stroke-width="1"
        />
        <g v-for="idx in xTickIndices" :key="`x-${idx}`">
          <line
            :x1="xForIndex(idx)"
            :x2="xForIndex(idx)"
            :y1="pad.top + plotH"
            :y2="pad.top + plotH + 5"
            stroke="#94a3b8"
          />
          <text
            :x="xForIndex(idx)"
            :y="pad.top + plotH + 20"
            text-anchor="middle"
            class="axis-text tabular-nums"
          >
            {{ dailyResults[idx].date }}
          </text>
        </g>
        <text
          :x="pad.left + plotW / 2"
          :y="height - 8"
          text-anchor="middle"
          class="axis-label"
        >
          Fecha del ciclo
        </text>
      </svg>
    </div>

    <div class="chart-footer-bar">
      <div v-if="hoveredItem" class="hover-readout tabular-nums">
        <strong>{{ hoveredItem.date }}</strong> ·
        Tmin/Tmax:
        <strong>
          {{ hoveredItem.tMin !== null ? `${hoveredItem.tMin}°` : '—' }} /
          {{ hoveredItem.tMax !== null ? `${hoveredItem.tMax}°` : '—' }}
        </strong> ·
        GDD día: <strong>{{ formatGdd(hoveredItem.dailyGdd, displayDecimals) }}</strong> ·
        Acumulado:
        <strong>{{ formatGdd(hoveredItem.accumulatedGdd, displayDecimals) }}</strong> ·
        Etapa orientativa: <strong>{{ hoveredItem.estimatedStage.label }}</strong> ·
        <span>{{ hoveredItem.coverageLabel }}</span>
      </div>
      <div v-else class="hover-placeholder">
        Desliza el cursor sobre la gráfica para inspeccionar temperaturas, GDD diario, acumulado y etapa orientativa por fecha.
      </div>

      <div v-if="stageCrossingMarkers.length > 0" class="crossings-chips">
        <span
          v-for="m in stageCrossingMarkers"
          :key="m.stageName"
          class="badge badge-info tabular-nums"
        >
          Cruce {{ m.stageName }} ({{ m.thresholdGdd }} GDD): {{ m.date }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chart-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chart-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.chart-title {
  margin: 0;
  font-size: 1.04rem;
}

.chart-caption {
  margin: 2px 0 0;
  font-size: 0.83rem;
  color: var(--text-secondary);
}

.svg-scroll {
  overflow-x: auto;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: #ffffff;
  padding: 10px;
}

.gdd-svg {
  width: 100%;
  min-width: 620px;
  height: auto;
  display: block;
}

.series-group {
  animation: chartReveal 240ms var(--ease-out) both;
}

@keyframes chartReveal {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.axis-text {
  font-size: 11px;
  fill: #475569;
}

.axis-label {
  font-size: 11.5px;
  font-weight: 600;
  fill: #334155;
}

.threshold-label {
  font-size: 10.8px;
  font-weight: 700;
}

.hover-band {
  cursor: crosshair;
}

.chart-empty {
  padding: 28px;
  text-align: center;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
}

.chart-footer-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hover-readout,
.hover-placeholder {
  font-size: 0.84rem;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.hover-placeholder {
  color: var(--text-secondary);
}

.crossings-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
