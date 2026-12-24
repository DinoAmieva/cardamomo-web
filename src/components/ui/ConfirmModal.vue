<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useConfirm } from '@/composables/useConfirm'

const { state, accept, dismiss } = useConfirm()

function onKeydown(e) {
  if (state.show && e.key === 'Escape') dismiss()
}

onMounted(()  => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Transition name="fade">
    <div v-if="state.show" class="cm-overlay" @click.self="dismiss">
      <Transition name="slide-up">
        <div v-if="state.show" class="cm-dialog" role="dialog" aria-modal="true">
          <!-- Icono por variante -->
          <div class="cm-icon-wrap" :class="`cm-icon-wrap--${state.variant}`">
            <svg v-if="state.variant === 'danger'" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6"/><path d="M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
            <svg v-else-if="state.variant === 'warning'" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>

          <div class="cm-content">
            <h3 class="cm-title">{{ state.title }}</h3>
            <p v-if="state.message" class="cm-message">{{ state.message }}</p>
          </div>

          <div class="cm-actions">
            <button class="btn btn-ghost" @click="dismiss">{{ state.cancelLabel }}</button>
            <button
              class="btn"
              :class="state.variant === 'danger' ? 'btn-danger' : state.variant === 'warning' ? 'btn-warning' : 'btn-primary'"
              @click="accept"
            >
              {{ state.confirmLabel }}
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<style scoped>
.cm-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.cm-dialog {
  background: var(--color-surface, #fff);
  border-radius: var(--radius-lg, 12px);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.22);
  width: min(420px, 95vw);
  padding: 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  text-align: center;
}

/* Icono */
.cm-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.cm-icon-wrap--danger  { background: #fee2e2; color: var(--color-terracota, #C0613A); }
.cm-icon-wrap--warning { background: #fef3c7; color: #d97706; }
.cm-icon-wrap--default { background: #e0e7ff; color: var(--color-primary, #4A5934); }

.cm-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.cm-title {
  font-family: var(--font-heading);
  font-size: 1.0625rem;
  font-weight: 600;
  margin: 0;
  color: var(--color-text);
}

.cm-message {
  font-size: 0.9rem;
  color: var(--color-text-muted);
  margin: 0;
  line-height: 1.5;
}

.cm-actions {
  display: flex;
  gap: 0.75rem;
  width: 100%;
  justify-content: center;
}

.cm-actions .btn {
  flex: 1;
  max-width: 160px;
}

/* Botón variante danger */
.btn-danger {
  background-color: var(--color-terracota, #C0613A);
  color: #fff;
  border: none;
}

.btn-danger:hover {
  background-color: color-mix(in srgb, var(--color-terracota, #C0613A) 85%, black);
}

.btn-warning {
  background-color: #d97706;
  color: #fff;
  border: none;
}

/* Transiciones */
.fade-enter-active,
.fade-leave-active { transition: opacity 0.18s ease; }
.fade-enter-from,
.fade-leave-to     { opacity: 0; }

.slide-up-enter-active,
.slide-up-leave-active { transition: transform 0.2s ease, opacity 0.2s ease; }
.slide-up-enter-from   { transform: translateY(16px) scale(0.97); opacity: 0; }
.slide-up-leave-to     { transform: translateY(8px)  scale(0.97); opacity: 0; }
</style>