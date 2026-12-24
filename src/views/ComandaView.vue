<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useToast } from 'vue-toastification'
import { ordenService } from '@/services/api'

const toast = useToast()

const AREAS = ['COCINA', 'BARRA']
const URGENCIA_WARN  = 10 * 60 * 1000  // 10 min en ms
const URGENCIA_PELIGRO = 20 * 60 * 1000 // 20 min en ms

const areaSeleccionada = ref('COCINA')
const ordenes          = ref([])
const loading          = ref(false)
const now              = ref(Date.now())
const ultimoRefresco   = ref(null)

let interval = null

// Órdenes pendientes con solo los items del área seleccionada
const ordenesArea = computed(() => {
  return ordenes.value
    .map(o => ({
      ...o,
      itemsArea: (o.items ?? []).filter(
        item => item.producto?.areaProduccion === areaSeleccionada.value
      ),
    }))
    .filter(o => o.itemsArea.length > 0)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha)) // más antiguas primero
})

async function cargarOrdenes() {
  loading.value = true
  try {
    const { data } = await ordenService.getAll({ estado: 'Pendiente', size: 100, page: 0 })
    const raw = data && typeof data === 'object' && 'content' in data
      ? data.content
      : (Array.isArray(data) ? data : [])
    ordenes.value      = raw
    ultimoRefresco.value = new Date()
    now.value          = Date.now()
  } catch {
    toast.error('Error al cargar las comandas.')
  } finally {
    loading.value = false
  }
}

async function entregar(orden) {
  try {
    await ordenService.updateEstado(orden.id, 'Entregada')
    ordenes.value = ordenes.value.filter(o => o.id !== orden.id)
    toast.success(`Orden #${orden.id} entregada.`)
  } catch {
    toast.error('Error al marcar como entregada.')
  }
}

function tiempoTranscurrido(iso) {
  if (!iso) return ''
  const diff = now.value - new Date(iso).getTime()
  const secs = Math.floor(diff / 1000)
  if (secs < 60)  return `${secs} s`
  const mins = Math.floor(secs / 60)
  if (mins < 60)  return `${mins} min`
  const hrs = Math.floor(mins / 60)
  return `${hrs}h ${mins % 60}min`
}

function urgenciaClass(iso) {
  if (!iso) return ''
  const diff = now.value - new Date(iso).getTime()
  if (diff >= URGENCIA_PELIGRO) return 'urgencia--peligro'
  if (diff >= URGENCIA_WARN)    return 'urgencia--warn'
  return 'urgencia--ok'
}

function mesaLabel(orden) {
  if (orden.zona || orden.numeroMesa) {
    return [orden.zona, orden.numeroMesa].filter(Boolean).join(' · ')
  }
  return orden.mesa ?? `Orden #${orden.id}`
}

function formatHora(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' }).format(new Date(iso))
}

function formatRefresco(date) {
  if (!date) return ''
  return new Intl.DateTimeFormat('es-MX', { timeStyle: 'medium' }).format(date)
}

onMounted(() => {
  cargarOrdenes()
  interval = setInterval(cargarOrdenes, 30_000)
})

onUnmounted(() => {
  clearInterval(interval)
})
</script>

<template>
  <div class="comanda-root">

    <!-- ── Barra superior ──────────────────────────────────────── -->
    <div class="comanda-topbar">
      <div class="area-tabs">
        <button
          v-for="area in AREAS"
          :key="area"
          class="area-tab"
          :class="{ 'area-tab--active': areaSeleccionada === area }"
          @click="areaSeleccionada = area"
        >{{ area }}</button>
      </div>

      <div class="topbar-meta">
        <span v-if="loading" class="comanda-spinner">
          <span class="spinner" />
          Actualizando…
        </span>
        <span v-else-if="ultimoRefresco" class="refresco-info">
          Actualizado: {{ formatRefresco(ultimoRefresco) }}
        </span>
        <button
          class="btn btn-ghost btn-icon"
          :disabled="loading"
          title="Refrescar ahora"
          @click="cargarOrdenes"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"/>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- ── Loading inicial ─────────────────────────────────────── -->
    <div v-if="loading && ordenes.length === 0" class="comanda-loading">
      <span class="spinner spinner--lg" />
      <span>Cargando comandas…</span>
    </div>

    <!-- ── Sin comandas ────────────────────────────────────────── -->
    <div v-else-if="ordenesArea.length === 0" class="comanda-vacia">
      <svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
        <rect x="9" y="3" width="6" height="4" rx="1"/>
        <path d="M9 12l2 2 4-4"/>
      </svg>
      <p class="comanda-vacia__titulo">Sin comandas pendientes</p>
      <p class="comanda-vacia__sub">{{ areaSeleccionada }} está al día</p>
    </div>

    <!-- ── Grid de comandas ────────────────────────────────────── -->
    <div v-else class="comanda-grid">
      <div
        v-for="orden in ordenesArea"
        :key="orden.id"
        class="comanda-card"
        :class="urgenciaClass(orden.fecha)"
      >
        <!-- Cabecera -->
        <div class="card-head">
          <div class="card-mesa">{{ mesaLabel(orden) }}</div>
          <div class="card-meta">
            <span class="card-id">#{{ orden.id }}</span>
            <span class="card-tiempo" :class="urgenciaClass(orden.fecha)">
              {{ formatHora(orden.fecha) }} · {{ tiempoTranscurrido(orden.fecha) }}
            </span>
          </div>
        </div>

        <!-- Items -->
        <ul class="card-items">
          <li v-for="item in orden.itemsArea" :key="item.productoId ?? item.producto?.id" class="card-item">
            <span class="item-cantidad">{{ item.cantidad }}×</span>
            <span class="item-nombre">{{ item.producto?.nombre ?? `Producto #${item.productoId}` }}</span>
          </li>
        </ul>

        <!-- Notas (si las hay) -->
        <p v-if="orden.notas" class="card-notas">{{ orden.notas }}</p>

        <!-- Botón entregar -->
        <button class="btn-entregar" @click="entregar(orden)">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          Entregada
        </button>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* ── Layout raíz ──────────────────────────────────────────────── */
.comanda-root {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 1rem 1.25rem;
  gap: 1rem;
}

/* ── Barra superior ───────────────────────────────────────────── */
.comanda-topbar {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.area-tabs {
  display: flex;
  gap: 0.5rem;
}

.area-tab {
  padding: 0.625rem 1.75rem;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
  letter-spacing: 0.05em;
}

.area-tab--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #fdfaf5;
}

.topbar-meta {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.comanda-spinner {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.refresco-info {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

/* ── Estados vacíos / loading ─────────────────────────────────── */
.comanda-loading,
.comanda-vacia {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 4rem 1rem;
  text-align: center;
  color: var(--color-text-muted);
}

.comanda-vacia svg {
  color: var(--color-border);
}

.comanda-vacia__titulo {
  font-family: var(--font-heading);
  font-size: 1.375rem;
  color: var(--color-text);
  margin: 0;
}

.comanda-vacia__sub {
  font-size: 1rem;
  margin: 0;
}

/* ── Grid de comandas ─────────────────────────────────────────── */
.comanda-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  align-content: start;
}

/* ── Tarjeta de comanda ───────────────────────────────────────── */
.comanda-card {
  background: var(--color-surface);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-lg, 12px);
  padding: 1.125rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  transition: border-color 0.2s;
}

.comanda-card.urgencia--warn    { border-color: #f59e0b; }
.comanda-card.urgencia--peligro { border-color: var(--color-danger); }

/* Cabecera */
.card-head {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.card-mesa {
  font-family: var(--font-heading);
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-text);
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  flex-wrap: wrap;
}

.card-id {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.card-tiempo {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.card-tiempo.urgencia--warn    { color: #b45309; }
.card-tiempo.urgencia--peligro { color: var(--color-danger); }

/* Items */
.card-items {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  border-top: 1px solid var(--color-border);
  padding-top: 0.875rem;
}

.card-item {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.item-cantidad {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-primary);
  min-width: 2rem;
  line-height: 1;
}

.item-nombre {
  font-size: 1.0625rem;
  font-weight: 500;
  color: var(--color-text);
  line-height: 1.3;
}

/* Notas */
.card-notas {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  background: var(--color-surface-hover, #f9f7f3);
  border-radius: var(--radius);
  padding: 0.5rem 0.75rem;
  margin: 0;
  font-style: italic;
  border-left: 3px solid var(--color-border);
}

/* Botón entregar */
.btn-entregar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.875rem 1rem;
  border: none;
  border-radius: var(--radius-md);
  background: var(--color-primary);
  color: #fdfaf5;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.15s, transform 0.1s;
  margin-top: auto;
  letter-spacing: 0.03em;
}

.btn-entregar:hover  { opacity: 0.88; }
.btn-entregar:active { transform: scale(0.98); }

/* ── Responsive tablet ────────────────────────────────────────── */
@media (max-width: 600px) {
  .comanda-root { padding: 0.75rem; }
  .comanda-grid { grid-template-columns: 1fr; }
  .area-tab     { padding: 0.5rem 1.25rem; font-size: 0.9375rem; }
}
</style>