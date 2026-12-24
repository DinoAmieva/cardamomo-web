<script setup>
import { ref, onMounted } from 'vue'
import { reporteService } from '@/services/api'

const loadingInit = ref(false)

// Métricas
const ingresos        = ref(null)
const costos          = ref(null)
const totalOrdenes    = ref(null)
const ticketPromedio  = ref(null)

// Top productos
const topProductos = ref([])

// Filtro de período
const PERIODOS = [
  { label: 'Hoy',        value: 'hoy' },
  { label: 'Esta semana', value: 'semana' },
  { label: 'Este mes',   value: 'mes' },
]
const periodoActivo = ref('mes')

onMounted(() => cargarReporte())

async function cargarReporte() {
  loadingInit.value = true
  ingresos.value       = null
  costos.value         = null
  totalOrdenes.value   = null
  ticketPromedio.value = null
  topProductos.value   = []

  try {
    const hoy = new Date()
    const desde = new Date()
    if (periodoActivo.value === 'hoy') {
      desde.setHours(0, 0, 0, 0)
    } else if (periodoActivo.value === 'semana') {
      desde.setDate(hoy.getDate() - 7)
    } else {
      desde.setDate(1)
      desde.setHours(0, 0, 0, 0)
    }
    const params = {
      desde: desde.toISOString(),
      hasta: hoy.toISOString(),
    }
    const [ventasRes, costosRes] = await Promise.all([
      reporteService.getVentas(params).catch(() => ({ data: {} })),
      reporteService.getCostos(params).catch(() => ({ data: {} })),
    ])

    const ventas = ventasRes.data
    const costos_ = costosRes.data

    ingresos.value       = ventas.ingresos       ?? ventas.total        ?? null
    totalOrdenes.value   = ventas.totalOrdenes   ?? ventas.ordenes      ?? null
    ticketPromedio.value = ventas.ticketPromedio ?? ventas.ticket       ?? null
    costos.value         = costos_.costos        ?? costos_.total       ?? null
    topProductos.value   = ventas.topProductos   ?? ventas.productos    ?? []
  } catch (e) {
    console.error('ReportesView:', e)
  } finally {
    loadingInit.value = false
  }
}

function cambiarPeriodo(valor) {
  periodoActivo.value = valor
  cargarReporte()
}

function formatCurrency(val) {
  if (val == null) return '—'
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val)
}

function formatNum(val) {
  if (val == null) return '—'
  return new Intl.NumberFormat('es-MX').format(val)
}

const maxVentas = () =>
  topProductos.value.length ? Math.max(...topProductos.value.map(p => p.cantidad ?? p.totalVendido ?? 0)) : 1
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Reportes</h1>
        <p class="page-subtitle">Resumen de ventas y costos</p>
      </div>
      <!-- Filtro de período -->
      <div class="filtros-bar">
        <button
          v-for="p in PERIODOS"
          :key="p.value"
          class="btn btn-sm"
          :class="periodoActivo === p.value ? 'btn-primary' : 'btn-ghost'"
          @click="cambiarPeriodo(p.value)"
        >
          {{ p.label }}
        </button>
      </div>
    </div>

    <div v-if="loadingInit" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando reporte…</span>
    </div>

    <div v-else>
      <!-- Métricas -->
      <div class="metricas-grid">
        <div class="card metric-card">
          <div class="metric-label">Ingresos</div>
          <div class="metric-value metric-value--primary">{{ formatCurrency(ingresos) }}</div>
        </div>
        <div class="card metric-card">
          <div class="metric-label">Costos</div>
          <div class="metric-value">{{ formatCurrency(costos) }}</div>
        </div>
        <div class="card metric-card">
          <div class="metric-label">Órdenes</div>
          <div class="metric-value">{{ formatNum(totalOrdenes) }}</div>
        </div>
        <div class="card metric-card">
          <div class="metric-label">Ticket promedio</div>
          <div class="metric-value">{{ formatCurrency(ticketPromedio) }}</div>
        </div>
      </div>

      <!-- Top productos -->
      <div class="card" style="margin-top:1.5rem">
        <div class="card-header">
          <h3>Productos más vendidos</h3>
        </div>

        <div v-if="topProductos.length === 0" class="empty-top">
          <p class="text-muted text-sm">Sin datos para el período seleccionado.</p>
        </div>

        <div v-else class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Unidades vendidas</th>
                <th>Ingresos</th>
                <th style="width:180px"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in topProductos" :key="item.productoId ?? index">
                <td class="text-muted text-sm">{{ index + 1 }}</td>
                <td class="font-medium">{{ item.nombre ?? item.producto?.nombre ?? '—' }}</td>
                <td class="text-sm text-muted">{{ item.categoria ?? item.producto?.categoria?.nombre ?? '—' }}</td>
                <td>{{ formatNum(item.cantidad ?? item.totalVendido) }}</td>
                <td class="font-medium">{{ formatCurrency(item.ingresos ?? item.total) }}</td>
                <td>
                  <div class="bar-wrap">
                    <div
                      class="bar-fill"
                      :style="{
                        width: `${Math.min(((item.cantidad ?? item.totalVendido ?? 0) / maxVentas()) * 100, 100)}%`
                      }"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filtros-bar {
  display: flex;
  gap: 0.5rem;
}

.metricas-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

@media (max-width: 900px) {
  .metricas-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.metric-card {
  padding: 1.25rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.metric-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.metric-value {
  font-family: var(--font-heading);
  font-size: 1.75rem;
  color: var(--color-text);
  line-height: 1.1;
}

.metric-value--primary {
  color: var(--color-primary);
}

.empty-top {
  padding: 2.5rem 1rem;
  text-align: center;
}

/* Barra proporcional */
.bar-wrap {
  height: 6px;
  background: var(--color-border);
  border-radius: 999px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: var(--color-primary);
  border-radius: 999px;
  transition: width 0.3s ease;
}
</style>