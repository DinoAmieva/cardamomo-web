<script setup>
import { ref, computed, onMounted } from 'vue'
import { useInsumoStore } from '@/stores/insumoStore'
import { useOrdenStore } from '@/stores/ordenStore'
import { ordenService, reservacionService } from '@/services/api'

const insumoStore = useInsumoStore()
const ordenStore  = useOrdenStore()

const ingresoDia        = ref(0)
const loadingExtra      = ref(false)
const reservacionesHoy  = ref([])
const loadingReservas   = ref(false)

const insumosActivos = computed(() => insumoStore.insumos.length)
const alertasCount   = computed(() => insumoStore.alertas.length)

const ordenesHoy = computed(() => {
  const hoy = new Date().toISOString().slice(0, 10)
  return ordenStore.ordenes.filter(o => o.fecha?.startsWith(hoy)).length
})

const ultimasOrdenes = computed(() => ordenStore.ordenes.slice(0, 5))
const alertasTop     = computed(() => insumoStore.alertas.slice(0, 5))

function estadoClass(estado) {
  const map = {
    PENDIENTE:  'status-pill--pending',
    ENTREGADA:  'status-pill--delivered',
    CANCELADA:  'status-pill--cancelled',
  }
  return map[estado] ?? 'status-pill--pending'
}

function reservaBadgeClass(estado) {
  const e = estado?.toUpperCase()
  if (e === 'CONFIRMADA')  return 'status-pill--ok'
  if (e === 'CANCELADA')   return 'status-pill--danger'
  if (e === 'COMPLETADA')  return 'dash-badge--completada'
  return 'status-pill--pending'
}

function formatCurrency(val) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val ?? 0)
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
}

function stockClass(insumo) {
  if (!insumo.stockActual || insumo.stockActual <= 0) return 'status-pill--danger'
  if (insumo.stockActual <= insumo.stockMinimo) return 'status-pill--warning'
  return 'status-pill--ok'
}

function stockLabel(insumo) {
  if (!insumo.stockActual || insumo.stockActual <= 0) return 'Sin stock'
  if (insumo.stockActual <= insumo.stockMinimo) return 'Bajo'
  return 'OK'
}

onMounted(async () => {
  loadingExtra.value  = true
  loadingReservas.value = true

  await Promise.all([
    insumoStore.fetchInsumos(),
    insumoStore.fetchAlertas(),
    ordenStore.fetchOrdenes(),
    // Ingreso del día
    ordenService.getAll().then(({ data }) => {
      const hoy = new Date().toISOString().slice(0, 10)
      ingresoDia.value = (data ?? [])
        .filter(o => o.fecha?.startsWith(hoy) && o.estado !== 'CANCELADA')
        .reduce((sum, o) => sum + (o.total ?? 0), 0)
    }).catch(() => {}).finally(() => { loadingExtra.value = false }),
    // Reservaciones de hoy
    reservacionService.getHoy().then(({ data }) => {
      reservacionesHoy.value = data ?? []
    }).catch(() => { reservacionesHoy.value = [] }).finally(() => { loadingReservas.value = false }),
  ])
})
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Resumen del día</p>
      </div>
    </div>

    <!-- Métricas -->
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-card__label">Insumos activos</div>
        <div class="metric-card__value">
          <span v-if="insumoStore.loading" class="spinner" />
          <span v-else>{{ insumosActivos }}</span>
        </div>
        <div class="metric-card__sub">en inventario</div>
      </div>

      <div class="metric-card" :class="{ 'metric-card--warning': alertasCount > 0 }">
        <div class="metric-card__label">Alertas de stock</div>
        <div class="metric-card__value">
          <span v-if="insumoStore.loading" class="spinner" />
          <span v-else>{{ alertasCount }}</span>
        </div>
        <div class="metric-card__sub">insumos bajo mínimo</div>
      </div>

      <div class="metric-card">
        <div class="metric-card__label">Órdenes hoy</div>
        <div class="metric-card__value">
          <span v-if="ordenStore.loading" class="spinner" />
          <span v-else>{{ ordenesHoy }}</span>
        </div>
        <div class="metric-card__sub">del día actual</div>
      </div>

      <div class="metric-card">
        <div class="metric-card__label">Ingreso del día</div>
        <div class="metric-card__value">
          <span v-if="loadingExtra" class="spinner" />
          <span v-else>{{ formatCurrency(ingresoDia) }}</span>
        </div>
        <div class="metric-card__sub">órdenes no canceladas</div>
      </div>
    </div>

    <!-- Fila inferior -->
    <div class="dashboard-bottom dashboard-bottom--3col">
      <!-- Últimas órdenes -->
      <div class="card">
        <div class="card-header">
          <h3>Últimas órdenes</h3>
          <RouterLink to="/ordenes" class="btn btn-ghost btn-sm">Ver todas</RouterLink>
        </div>

        <div v-if="ordenStore.loading" class="loading-state">
          <span class="spinner spinner--lg" />
          <span>Cargando órdenes…</span>
        </div>

        <div v-else-if="ultimasOrdenes.length === 0" class="loading-state">
          <span class="text-muted text-sm">No hay órdenes registradas.</span>
        </div>

        <div v-else class="table-wrapper" style="border:none; border-radius:0">
          <table class="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Mesa / ID</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="orden in ultimasOrdenes" :key="orden.id">
                <td class="text-muted text-sm">{{ orden.id }}</td>
                <td>{{ orden.zona && orden.numeroMesa ? orden.zona + ' · ' + orden.numeroMesa : (orden.zona ?? orden.numeroMesa ?? orden.mesa ?? orden.identificador ?? '—') }}</td>
                <td class="font-medium">{{ formatCurrency(orden.total) }}</td>
                <td>
                  <span class="status-pill" :class="estadoClass(orden.estado)">
                    {{ orden.estado }}
                  </span>
                </td>
                <td class="text-muted text-sm">{{ formatDate(orden.fecha) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Reservaciones de hoy -->
      <div class="card">
        <div class="card-header">
          <h3>Reservaciones de hoy</h3>
          <RouterLink to="/reservaciones" class="btn btn-ghost btn-sm">Ver todas</RouterLink>
        </div>

        <div v-if="loadingReservas" class="loading-state">
          <span class="spinner spinner--lg" />
          <span>Cargando…</span>
        </div>

        <div v-else-if="reservacionesHoy.length === 0" class="card-body">
          <p class="text-muted text-sm" style="text-align:center;padding:0.5rem 0">
            Sin reservaciones para hoy.
          </p>
        </div>

        <ul v-else class="alert-list">
          <li v-for="r in reservacionesHoy" :key="r.id" class="alert-list__item">
            <div class="alert-list__info">
              <span class="font-medium text-sm">{{ r.hora }} — {{ r.nombreCliente }}</span>
              <span class="text-xs text-muted">
                {{ r.numPersonas ?? r.personas }} {{ (r.numPersonas ?? r.personas) === 1 ? 'persona' : 'personas' }}
                <span v-if="r.mesa"> · {{ r.mesa }}</span>
              </span>
            </div>
            <span class="status-pill" :class="reservaBadgeClass(r.estado)">
              {{ r.estado ?? '—' }}
            </span>
          </li>
        </ul>
      </div>

      <!-- Alertas de stock -->
      <div class="card">
        <div class="card-header">
          <h3>Alertas de stock</h3>
          <RouterLink to="/insumos" class="btn btn-ghost btn-sm">Ver insumos</RouterLink>
        </div>

        <div v-if="insumoStore.loading" class="loading-state">
          <span class="spinner spinner--lg" />
          <span>Cargando alertas…</span>
        </div>

        <div v-else-if="alertasTop.length === 0" class="card-body">
          <div class="alert alert--success">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Todo el stock está en niveles normales.
          </div>
        </div>

        <ul v-else class="alert-list">
          <li
            v-for="insumo in alertasTop"
            :key="insumo.id"
            class="alert-list__item"
          >
            <div class="alert-list__info">
              <span class="font-medium text-sm">{{ insumo.nombre }}</span>
              <span class="text-xs text-muted">
                Stock: {{ insumo.stockActual }} / Mínimo: {{ insumo.stockMinimo }}
                {{ insumo.unidadMedida?.nombre ?? '' }}
              </span>
            </div>
            <span class="status-pill" :class="stockClass(insumo)">
              {{ stockLabel(insumo) }}
            </span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

@media (max-width: 1200px) {
  .metrics-grid { grid-template-columns: repeat(2, 1fr); }
}

.dashboard-bottom {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 1.5rem;
  align-items: start;
}

.dashboard-bottom--3col {
  grid-template-columns: 1fr 300px 300px;
}

@media (max-width: 1200px) {
  .dashboard-bottom--3col { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 1100px) {
  .dashboard-bottom { grid-template-columns: 1fr; }
}

@media (max-width: 768px) {
  .dashboard-bottom--3col { grid-template-columns: 1fr; }
}

.dash-badge--completada {
  background: #e5e7eb;
  color: #6b7280;
}

/* Alert list */
.alert-list {
  padding: 0.5rem 0;
}

.alert-list__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
}

.alert-list__item:last-child {
  border-bottom: none;
}

.alert-list__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
</style>