<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { AlertTriangle } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

function handleKeydown(e: KeyboardEvent) {
  if (props.open && e.key === 'Escape') {
    emit('cancel')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="open"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        @click.self="emit('cancel')"
      >
        <div class="modal-panel">
          <div class="modal-header">
            <div class="modal-icon" aria-hidden="true">
              <AlertTriangle :size="20" />
            </div>
            <h3>{{ title }}</h3>
          </div>
          <p class="modal-body">{{ message }}</p>
          <div class="modal-actions">
            <button
              type="button"
              class="btn btn-secondary"
              @click="emit('cancel')"
            >
              {{ cancelLabel || 'Cancelar' }}
            </button>
            <button
              type="button"
              class="btn btn-danger-solid"
              @click="emit('confirm')"
            >
              {{ confirmLabel || 'Confirmar eliminación' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 100;
}

.modal-panel {
  width: 100%;
  max-width: 440px;
  background: #ffffff;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  border: 1px solid var(--border-color);
  padding: 22px;
  transform-origin: center;
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.06rem;
  color: var(--text-primary);
}

.modal-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--danger-bg);
  color: #dc2626;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.modal-body {
  margin: 0 0 20px;
  font-size: 0.91rem;
  color: var(--text-secondary);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* Modal enter/exit animation (emil-design-eng & animate RECIPES.md) */
.modal-fade-enter-active {
  transition: opacity 240ms var(--ease-out);
}
.modal-fade-leave-active {
  transition: opacity 180ms var(--ease-out);
}
.modal-fade-enter-active .modal-panel {
  transition:
    opacity 240ms var(--ease-out),
    transform 240ms var(--ease-out);
}
.modal-fade-leave-active .modal-panel {
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .modal-panel,
.modal-fade-leave-to .modal-panel {
  opacity: 0;
  transform: scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .modal-fade-enter-from .modal-panel,
  .modal-fade-leave-to .modal-panel {
    transform: none;
  }
}
</style>
