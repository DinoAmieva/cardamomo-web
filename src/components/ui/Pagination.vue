<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: { type: Number, required: true },  // 1-based
  totalPages:  { type: Number, required: true },
})

const emit = defineEmits(['page-change'])

const pages = computed(() => {
  const total = props.totalPages
  const cur   = props.currentPage
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)

  let start = Math.max(1, cur - 2)
  const end = Math.min(total, start + 4)
  start = Math.max(1, end - 4)   // ajusta si end se recortó
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
})

function go(page) {
  if (page < 1 || page > props.totalPages || page === props.currentPage) return
  emit('page-change', page)
}
</script>

<template>
  <div v-if="totalPages > 1" class="pagination">
    <!-- Anterior -->
    <button
      class="pag-btn"
      :disabled="currentPage === 1"
      title="Página anterior"
      @click="go(currentPage - 1)"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 18 9 12 15 6"/>
      </svg>
    </button>

    <!-- Ellipsis izquierdo -->
    <span v-if="pages[0] > 1" class="pag-ellipsis">…</span>

    <!-- Números -->
    <button
      v-for="p in pages"
      :key="p"
      class="pag-btn"
      :class="{ 'pag-btn--active': p === currentPage }"
      @click="go(p)"
    >{{ p }}</button>

    <!-- Ellipsis derecho -->
    <span v-if="pages[pages.length - 1] < totalPages" class="pag-ellipsis">…</span>

    <!-- Siguiente -->
    <button
      class="pag-btn"
      :disabled="currentPage === totalPages"
      title="Página siguiente"
      @click="go(currentPage + 1)"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  padding: 1.25rem 0 0.25rem;
}

.pag-btn {
  min-width: 34px;
  height: 34px;
  padding: 0 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius, 6px);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.875rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}

.pag-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pag-btn--active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #fdfaf5;
  font-weight: 600;
  pointer-events: none;
}

.pag-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pag-ellipsis {
  padding: 0 0.25rem;
  color: var(--color-text-muted);
  font-size: 0.875rem;
  line-height: 34px;
}
</style>