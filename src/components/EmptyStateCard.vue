<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  icon: Component
  stepBadge?: string
  title: string
  description: string
}>()
</script>

<template>
  <div class="empty-state">
    <div v-if="stepBadge" class="empty-step-badge">{{ stepBadge }}</div>
    <div class="empty-icon-wrap" aria-hidden="true">
      <component :is="icon" :size="28" />
    </div>
    <h3>{{ title }}</h3>
    <p>{{ description }}</p>
    <div v-if="$slots.actions" class="empty-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  text-align: center;
  padding: 42px 24px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.empty-step-badge {
  display: inline-block;
  margin-bottom: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  border: 1px solid #bbf7d0;
}

.empty-icon-wrap {
  width: 52px;
  height: 52px;
  margin: 0 auto 12px;
  border-radius: 12px;
  background: var(--bg-subtle);
  color: var(--brand-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-state h3 {
  margin: 0 0 6px;
  font-size: 1.08rem;
  color: var(--text-primary);
}

.empty-state p {
  margin: 0 auto 20px;
  max-width: 520px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.empty-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
