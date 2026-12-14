<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Sprout, CheckCircle2, AlertTriangle } from 'lucide-vue-next'

const route = useRoute()

const isCropsSection = computed(() => route.path.startsWith('/cultivos'))
const isVerificationSection = computed(() => route.path.startsWith('/verificacion'))
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="container topbar-inner">
        <router-link to="/cultivos" class="brand">
          <div class="brand-icon" aria-hidden="true">
            <Sprout :size="20" />
          </div>
          <div>
            <div class="brand-title">Módulo Fenológico GDD</div>
            <div class="brand-subtitle">
              Universidad Nacional de Loja · Carrera de Computación · Prototipo Piloto
            </div>
          </div>
        </router-link>

        <nav class="main-nav" aria-label="Navegación principal">
          <router-link
            to="/cultivos"
            class="nav-link"
            :class="{ active: isCropsSection }"
          >
            Cultivos y ciclos
          </router-link>
          <router-link
            to="/verificacion"
            class="nav-link"
            :class="{ active: isVerificationSection }"
          >
            <CheckCircle2 :size="15" />
            Verificación de cálculo (RF-16)
          </router-link>
        </nav>
      </div>
    </header>

    <div class="pilot-strip">
      <div class="container pilot-strip-inner">
        <span class="badge badge-simulated">
          <AlertTriangle :size="13" />
          SOLO DATOS SIMULADOS (SIN SENSORES REALES)
        </span>
        <span class="badge badge-provisional">
          REGLAS PROVISIONALES (P-01 a P-13)
        </span>
        <span class="pilot-strip-note">
          Herramienta académica experimental · Estimación térmica orientativa
        </span>
      </div>
    </div>

    <main class="main-content">
      <div class="container">
        <slot />
      </div>
    </main>

    <footer class="app-footer">
      <div class="container footer-inner">
        <div>
          Proyecto 32-DI-FEIRNR-2025 · Marco IA593 · Prototipo web experimental sin
          cuentas de usuario ni conexión a sensores físicos.
        </div>
        <div>
          Persistencia local de navegador (Opción A · sujeta a P-04 y P-09).
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar {
  background: #0f291e;
  color: #ffffff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.topbar-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-top: 12px;
  padding-bottom: 12px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: inherit;
  text-decoration: none;
}

.brand:hover {
  text-decoration: none;
}

.brand-icon {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.14);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #86efac;
  flex-shrink: 0;
}

.brand-title {
  font-weight: 700;
  font-size: 1.02rem;
  line-height: 1.2;
}

.brand-subtitle {
  font-size: 0.77rem;
  color: #cbd5e1;
}

.main-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 7px;
  color: #e2e8f0;
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    transform var(--dur-press) var(--ease-out),
    background-color 150ms ease,
    color 150ms ease;
}

.nav-link:active {
  transform: scale(0.97);
}

@media (hover: hover) and (pointer: fine) {
  .nav-link:hover:not(.active) {
    background: rgba(255, 255, 255, 0.11);
    color: #ffffff;
    text-decoration: none;
  }
}

.nav-link.active {
  background: #ffffff;
  color: #0f291e;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.pilot-strip {
  background: #fffdf5;
  border-bottom: 1px solid #fde68a;
  padding: 7px 0;
}

.pilot-strip-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.pilot-strip-note {
  font-size: 0.81rem;
  color: #78350f;
}

.main-content {
  flex: 1;
  padding: 24px 0 48px;
}

.app-footer {
  background: #ffffff;
  border-top: 1px solid var(--border-color);
  padding: 14px 0;
  font-size: 0.79rem;
  color: var(--text-muted);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
}
</style>
