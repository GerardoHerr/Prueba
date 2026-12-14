<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

export interface BreadcrumbItem {
  label: string
  to?: string
}

defineProps<{
  items: BreadcrumbItem[]
}>()
</script>

<template>
  <nav class="breadcrumb" aria-label="Ruta de navegación">
    <template v-for="(item, idx) in items" :key="`${item.label}-${idx}`">
      <ChevronRight
        v-if="idx > 0"
        :size="14"
        class="breadcrumb-sep"
        aria-hidden="true"
      />
      <router-link v-if="item.to" :to="item.to" class="breadcrumb-link">
        {{ item.label }}
      </router-link>
      <span v-else class="breadcrumb-current">{{ item.label }}</span>
    </template>
  </nav>
</template>

<style scoped>
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 0.84rem;
  color: var(--text-muted);
  margin-bottom: 14px;
}

.breadcrumb-sep {
  color: var(--border-strong);
  flex-shrink: 0;
}

.breadcrumb-link {
  color: var(--text-secondary);
  font-weight: 500;
}

.breadcrumb-link:hover {
  color: var(--brand-primary);
}

.breadcrumb-current {
  color: var(--text-primary);
  font-weight: 600;
}
</style>
