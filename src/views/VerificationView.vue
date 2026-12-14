<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { CheckCircle2, Play, AlertCircle, BookOpen } from 'lucide-vue-next'
import {
  calculateDailyMinMaxGdd,
  calculateGddSeries,
  calculateHourlyDayGdd,
  DEFAULT_PROVISIONAL_OPTIONS,
  formatGdd
} from '@/domain/gddCalculator'
import type { GddMethod, SimulatedDailyRecord } from '@/domain/types'
import { parseFiniteNumber } from '@/domain/validation'

const method = ref<GddMethod>('daily_minmax_alt')
const tBaseInput = ref('10')
const tUpperInput = ref('30')
const toleranceInput = ref('0.01')
const displayDecimals = ref(3)

const dailySeriesText = ref('')
const hourlyInputText = ref('')
const expectedHourlyGdd = ref('')

const runExecuted = ref(false)
const parseErrors = ref<string[]>([])

interface DailyComparisonRow {
  date: string
  tMin: number
  tMax: number
  calculatedDaily: number
  calculatedAccumulated: number
  expectedDaily: number | null
  diffDaily: number | null
  withinTolerance: boolean | null
}

const dailyComparison = ref<DailyComparisonRow[]>([])
const hourlyResult = reactive<{
  calculatedGdd: number | null
  expectedGdd: number | null
  diff: number | null
  hoursCount: number
  withinTolerance: boolean | null
}>({
  calculatedGdd: null,
  expectedGdd: null,
  diff: null,
  hoursCount: 0,
  withinTolerance: null
})

function loadSpecDailyExample() {
  method.value = 'daily_minmax_alt'
  tBaseInput.value = '10'
  tUpperInput.value = '30'
  toleranceInput.value = '0.01'
  dailySeriesText.value = '2026-12-01, 8, 34, 10'
  runVerification()
}

function loadSpecHourlyExample() {
  method.value = 'hourly_primary'
  tBaseInput.value = '10'
  tUpperInput.value = '30'
  toleranceInput.value = '0.001'
  hourlyInputText.value = '12: 28, 32, 34'
  expectedHourlyGdd.value = '0.806'
  runVerification()
}

const totalCalculatedDaily = computed(() => {
  if (dailyComparison.value.length === 0) return 0
  return dailyComparison.value[dailyComparison.value.length - 1]
    .calculatedAccumulated
})

function runVerification() {
  parseErrors.value = []
  runExecuted.value = false
  dailyComparison.value = []
  hourlyResult.calculatedGdd = null

  const tBase = parseFiniteNumber(tBaseInput.value)
  if (tBase === null) {
    parseErrors.value.push('Tbase debe ser un valor numérico válido.')
    return
  }

  let tUpper: number | null = null
  if (tUpperInput.value.trim() !== '') {
    tUpper = parseFiniteNumber(tUpperInput.value)
    if (tUpper === null || tUpper <= tBase) {
      parseErrors.value.push(
        'Si ingresas Tsuperior, debe ser numérica y mayor que Tbase.'
      )
      return
    }
  }

  const tolerance = parseFiniteNumber(toleranceInput.value)
  if (tolerance === null || tolerance < 0) {
    parseErrors.value.push('La tolerancia debe ser un número mayor o igual a 0.')
    return
  }

  if (method.value === 'daily_minmax_alt') {
    const lines = dailySeriesText.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'))

    if (lines.length === 0) {
      parseErrors.value.push(
        'Ingresa al menos un registro diario en formato: AAAA-MM-DD, Tmin, Tmax [, GDD_esperado].'
      )
      return
    }

    const records: SimulatedDailyRecord[] = []
    const expectedList: Array<number | null> = []

    lines.forEach((line, idx) => {
      const parts = line.split(/[;,\t]+/).map((p) => p.trim())
      if (parts.length < 3) {
        parseErrors.value.push(
          `Línea ${idx + 1}: se esperan al menos 3 columnas (Fecha, Tmin, Tmax).`
        )
        return
      }
      const [dateStr, minStr, maxStr, expStr] = parts
      const tMin = parseFiniteNumber(minStr)
      const tMax = parseFiniteNumber(maxStr)
      const expVal =
        expStr !== undefined && expStr !== ''
          ? parseFiniteNumber(expStr)
          : null

      if (tMin === null || tMax === null || tMin > tMax) {
        parseErrors.value.push(
          `Línea ${idx + 1}: temperaturas inválidas o Tmin > Tmax.`
        )
        return
      }

      records.push({
        date: dateStr,
        tMin,
        tMax,
        origin: 'SIMULATED',
        isValid: true
      })
      expectedList.push(expVal)
    })

    if (parseErrors.value.length > 0) return

    const output = calculateGddSeries(
      {
        startDate: records[0].date,
        tBase,
        tUpper,
        stages: []
      },
      records,
      {
        ...DEFAULT_PROVISIONAL_OPTIONS,
        method: 'daily_minmax_alt',
        displayDecimals: displayDecimals.value
      }
    )

    dailyComparison.value = output.dailyResults.map((res, idx) => {
      const exp = expectedList[idx]
      const calcDirect = calculateDailyMinMaxGdd(
        res.tMin ?? 0,
        res.tMax ?? 0,
        tBase,
        tUpper
      )
      const diff = exp !== null ? Math.abs(calcDirect - exp) : null
      return {
        date: res.date,
        tMin: res.tMin ?? 0,
        tMax: res.tMax ?? 0,
        calculatedDaily: res.dailyGdd,
        calculatedAccumulated: res.accumulatedGdd,
        expectedDaily: exp,
        diffDaily: diff,
        withinTolerance: diff !== null ? diff <= tolerance : null
      }
    })
    runExecuted.value = true
  } else {
    const lines = hourlyInputText.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'))

    if (lines.length === 0) {
      parseErrors.value.push(
        'Ingresa al menos una hora en formato: hora(0-23): lectura1, lectura2...'
      )
      return
    }

    const hourlyReadings: Array<{ hour: number; values: number[] }> = []

    lines.forEach((line, idx) => {
      const colonIdx = line.indexOf(':')
      if (colonIdx === -1) {
        parseErrors.value.push(
          `Línea ${idx + 1}: usa el formato "hora: valor1, valor2".`
        )
        return
      }
      const hourNum = Number(line.slice(0, colonIdx).trim())
      const vals = line
        .slice(colonIdx + 1)
        .split(/[;,\s]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .map((s) => parseFiniteNumber(s))

      if (!Number.isInteger(hourNum) || hourNum < 0 || hourNum > 23) {
        parseErrors.value.push(
          `Línea ${idx + 1}: la hora debe ser un entero entre 0 y 23.`
        )
        return
      }
      if (vals.length === 0 || vals.some((v) => v === null)) {
        parseErrors.value.push(
          `Línea ${idx + 1}: todas las lecturas de temperatura deben ser numéricas.`
        )
        return
      }
      hourlyReadings.push({
        hour: hourNum,
        values: vals as number[]
      })
    })

    if (parseErrors.value.length > 0) return

    const res = calculateHourlyDayGdd(
      {
        date: '2026-12-01',
        tMin: 0,
        tMax: 0,
        hourlyReadings,
        origin: 'SIMULATED',
        isValid: true
      },
      tBase,
      tUpper
    )

    const exp =
      expectedHourlyGdd.value.trim() !== ''
        ? parseFiniteNumber(expectedHourlyGdd.value)
        : null
    const diff = exp !== null ? Math.abs(res.gdd - exp) : null

    hourlyResult.calculatedGdd = res.gdd
    hourlyResult.expectedGdd = exp
    hourlyResult.diff = diff
    hourlyResult.hoursCount = res.hoursAvailable
    hourlyResult.withinTolerance = diff !== null ? diff <= tolerance : null
    runExecuted.value = true
  }
}
</script>

<template>
  <section>
    <div class="page-header">
      <div>
        <h1 class="page-title">Verificación con series de referencia (RF-16)</h1>
        <p class="page-subtitle">
          Contrasta el cálculo GDD diario y acumulado con series conocidas o con
          los ejemplos documentados en la sección 11 de la especificación.
        </p>
      </div>
    </div>

    <div class="alert alert-provisional" style="margin-bottom: 18px">
      <AlertCircle :size="18" style="flex-shrink: 0; margin-top: 2px" />
      <div>
        <strong>Regla provisional (P-01 / CA-08):</strong> La tolerancia de
        redondeo y la fórmula definitiva entre el método horario (Sec. 11.2) y el
        método diario mín/máx (Sec. 11.3 / RB-07) están pendientes de confirmación
        antes de cerrar el criterio CA-08.
      </div>
    </div>

    <div class="card">
      <div class="examples-bar">
        <span class="examples-label">
          <BookOpen :size="15" />
          Cargar ejemplos de la especificación (Sec. 11):
        </span>
        <div class="actions-row">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            @click="loadSpecHourlyExample"
          >
            Ejemplo Sec. 11.2 (Horario: 1 hora)
          </button>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            @click="loadSpecDailyExample"
          >
            Ejemplo Sec. 11.3 (Diario Mín/Máx)
          </button>
        </div>
      </div>

      <div class="form-grid">
        <div class="form-field">
          <label for="ver-method">Método bajo evaluación (P-01)</label>
          <select id="ver-method" v-model="method" class="select">
            <option value="daily_minmax_alt">
              Método alternativo diario Mín/Máx (Sec. 11.3)
            </option>
            <option value="hourly_primary">
              Método principal horario (Sec. 11.2)
            </option>
          </select>
        </div>

        <div class="form-field">
          <label for="ver-tbase">Tbase (°C)</label>
          <input
            id="ver-tbase"
            v-model="tBaseInput"
            type="text"
            class="input tabular-nums"
          />
        </div>

        <div class="form-field">
          <label for="ver-tupper">Tsuperior (°C, opcional)</label>
          <input
            id="ver-tupper"
            v-model="tUpperInput"
            type="text"
            class="input tabular-nums"
            placeholder="Vacío = sin límite superior"
          />
        </div>

        <div class="form-field">
          <label for="ver-tol">Tolerancia de contraste (provisional P-01)</label>
          <input
            id="ver-tol"
            v-model="toleranceInput"
            type="text"
            class="input tabular-nums"
          />
        </div>
      </div>

      <div v-if="method === 'daily_minmax_alt'" style="margin-top: 16px">
        <div class="form-field">
          <label for="ver-daily-series">
            Serie diaria de referencia (AAAA-MM-DD, Tmin, Tmax [, GDD_esperado])
          </label>
          <textarea
            id="ver-daily-series"
            v-model="dailySeriesText"
            rows="5"
            class="textarea tabular-nums"
            placeholder="2026-12-01, 8, 34, 10"
          />
        </div>
      </div>

      <div v-else style="margin-top: 16px">
        <div class="form-grid">
          <div class="form-field" style="grid-column: span 2">
            <label for="ver-hourly-series">
              Lecturas horarias de referencia (hora: lectura1, lectura2, ...)
            </label>
            <textarea
              id="ver-hourly-series"
              v-model="hourlyInputText"
              rows="5"
              class="textarea tabular-nums"
              placeholder="12: 28, 32, 34"
            />
          </div>
          <div class="form-field">
            <label for="ver-hourly-expected">
              GDD diario esperado (opcional)
            </label>
            <input
              id="ver-hourly-expected"
              v-model="expectedHourlyGdd"
              type="text"
              class="input tabular-nums"
              placeholder="Ej. 0.806"
            />
          </div>
        </div>
      </div>

      <Transition name="field-msg">
        <div
          v-if="parseErrors.length > 0"
          class="alert alert-danger"
          style="margin-top: 14px"
        >
          <AlertCircle :size="18" />
          <div>
            <div v-for="err in parseErrors" :key="err">{{ err }}</div>
          </div>
        </div>
      </Transition>

      <div class="actions-row" style="margin-top: 16px">
        <button type="button" class="btn btn-primary" @click="runVerification">
          <Play :size="16" />
          Ejecutar contraste de cálculo
        </button>
      </div>
    </div>

    <Transition name="notice-fade">
      <div
        v-if="runExecuted && method === 'daily_minmax_alt'"
        class="card"
      >
        <div class="table-header">
          <h2 style="margin: 0; font-size: 1.05rem">
            Resultado del contraste diario
          </h2>
          <span class="badge badge-info tabular-nums">
            Acumulado total calculado:
            {{ formatGdd(totalCalculatedDaily, displayDecimals) }} GDD
          </span>
        </div>

        <div class="table-wrap" style="margin-top: 12px">
          <table class="data-table tabular-nums">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tmin (°C)</th>
                <th>Tmax (°C)</th>
                <th>GDD calculado</th>
                <th>Acumulado</th>
                <th>GDD esperado</th>
                <th>Diferencia abs.</th>
                <th>Estado (según tolerancia)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in dailyComparison" :key="row.date">
                <td>{{ row.date }}</td>
                <td>{{ row.tMin }}</td>
                <td>{{ row.tMax }}</td>
                <td>
                  <strong>{{ formatGdd(row.calculatedDaily, displayDecimals) }}</strong>
                </td>
                <td>{{ formatGdd(row.calculatedAccumulated, displayDecimals) }}</td>
                <td>
                  {{
                    row.expectedDaily !== null
                      ? formatGdd(row.expectedDaily, displayDecimals)
                      : '—'
                  }}
                </td>
                <td>
                  {{
                    row.diffDaily !== null
                      ? row.diffDaily.toFixed(4)
                      : '—'
                  }}
                </td>
                <td>
                  <span
                    v-if="row.withinTolerance === true"
                    class="badge badge-success"
                  >
                    <CheckCircle2 :size="13" />
                    Coincide en tolerancia
                  </span>
                  <span
                    v-else-if="row.withinTolerance === false"
                    class="badge badge-danger"
                  >
                    Fuera de tolerancia
                  </span>
                  <span v-else class="badge badge-neutral">Sin referencia</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Transition>

    <Transition name="notice-fade">
      <div
        v-if="
          runExecuted &&
          method === 'hourly_primary' &&
          hourlyResult.calculatedGdd !== null
        "
        class="card"
      >
        <h2 style="margin: 0 0 12px; font-size: 1.05rem">
          Resultado del contraste horario (Sec. 11.2)
        </h2>
        <div class="kpi-grid tabular-nums" style="margin-bottom: 0">
          <div class="kpi-card">
            <div class="kpi-label">Horas evaluadas</div>
            <div class="kpi-value">{{ hourlyResult.hoursCount }} / 24 h</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">GDD calculado</div>
            <div class="kpi-value">
              {{ formatGdd(hourlyResult.calculatedGdd, displayDecimals) }} GDD
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">GDD esperado</div>
            <div class="kpi-value">
              {{
                hourlyResult.expectedGdd !== null
                  ? `${formatGdd(hourlyResult.expectedGdd, displayDecimals)} GDD`
                  : 'No ingresado'
              }}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Contraste</div>
            <div class="kpi-value" style="font-size: 1rem">
              <span
                v-if="hourlyResult.withinTolerance === true"
                class="badge badge-success"
              >
                Coincide (diff: {{ hourlyResult.diff?.toFixed(5) }})
              </span>
              <span
                v-else-if="hourlyResult.withinTolerance === false"
                class="badge badge-danger"
              >
                Difiere (diff: {{ hourlyResult.diff?.toFixed(5) }})
              </span>
              <span v-else class="badge badge-neutral">Sin valor esperado</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.examples-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding-bottom: 14px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}

.examples-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 0.88rem;
  color: var(--text-primary);
}

.table-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
</style>
