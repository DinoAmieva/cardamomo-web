<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { reservacionService } from '@/services/api'
import { useConfirm } from '@/composables/useConfirm'
import Pagination from '@/components/ui/Pagination.vue'

const toast = useToast()
const { confirm } = useConfirm()

// ── Estado y filtros ──────────────────────────────────────────
const ESTADOS  = ['Todas', 'Pendiente', 'Confirmada', 'Cancelada', 'Completada']
const ESTADOS_CAMBIO = ['Pendiente', 'Confirmada', 'Cancelada', 'Completada']

const reservaciones    = ref([])
const loading          = ref(false)
const filtroEstado     = ref('Todas')
const filtroFecha      = ref('')
const page             = ref(1)
const totalPages       = ref(1)

const reservacionesFiltradas = computed(() => {
  if (filtroEstado.value === 'Todas') return reservaciones.value
  return reservaciones.value.filter(
    r => r.estado?.toUpperCase() === filtroEstado.value.toUpperCase()
  )
})

async function cargarReservaciones() {
  loading.value = true
  try {
    const pageParams = { page: page.value - 1, size: 20 }
    const { data } = filtroFecha.value
      ? await reservacionService.getByFecha(filtroFecha.value, pageParams)
      : await reservacionService.getAll(pageParams)
    if (data && typeof data === 'object' && 'content' in data) {
      reservaciones.value = data.content ?? []
      totalPages.value    = data.totalPages ?? 1
    } else {
      reservaciones.value = Array.isArray(data) ? data : []
      totalPages.value    = 1
    }
  } catch {
    reservaciones.value = []
  } finally {
    loading.value = false
  }
}

function aplicarFiltroFecha() {
  page.value = 1
  cargarReservaciones()
}

function limpiarFecha() {
  filtroFecha.value = ''
  page.value = 1
  cargarReservaciones()
}

onMounted(() => cargarReservaciones())

// ── Cambiar estado inline ─────────────────────────────────────
async function cambiarEstado(reservacion, nuevoEstado) {
  if (!nuevoEstado || nuevoEstado === reservacion.estado) return
  try {
    await reservacionService.cambiarEstado(reservacion.id, nuevoEstado)
    reservacion.estado = nuevoEstado
    toast.success(`Reservación marcada como ${nuevoEstado.toLowerCase()}.`)
  } catch {
    toast.error('Error al cambiar el estado.')
  }
}

// ── Eliminar ──────────────────────────────────────────────────
async function eliminar(reservacion) {
  const ok = await confirm({
    title:        'Eliminar reservación',
    message:      `¿Eliminar la reservación de ${reservacion.nombreCliente}?`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await reservacionService.eliminar(reservacion.id)
    reservaciones.value = reservaciones.value.filter(r => r.id !== reservacion.id)
    toast.success('Reservación eliminada.')
  } catch {
    toast.error('Error al eliminar la reservación.')
  }
}

// ── Modal crear / editar ──────────────────────────────────────
const modalAbierto  = ref(false)
const editando      = ref(null)   // null = crear, objeto = editar
const loadingGuardar = ref(false)

const FORM_VACIO = () => ({
  nombreCliente: '',
  telefono:      '',
  fecha:         '',
  hora:          '',
  numPersonas:   1,
  mesa:          '',
  notas:         '',
})

// Convierte cualquier formato de hora a HH:mm para input[type="time"]
function normalizarHora(hora) {
  if (!hora) return ''
  // Ya está en HH:mm o HH:mm:ss
  if (/^\d{2}:\d{2}/.test(hora)) return hora.slice(0, 5)
  // Formato 12h: "08:25 p. m." o "08:25 PM"
  const m = hora.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(a\.?\s*m\.?|p\.?\s*m\.?|AM|PM)/i)
  if (m) {
    let h = parseInt(m[1])
    const min = m[2]
    const period = m[3].replace(/[\s.]/g, '').toLowerCase()
    if (period === 'pm' && h !== 12) h += 12
    if (period === 'am' && h === 12) h = 0
    return `${String(h).padStart(2, '0')}:${min}`
  }
  return hora.slice(0, 5)
}

const form = ref(FORM_VACIO())

function abrirCrear() {
  editando.value = null
  form.value     = FORM_VACIO()
  modalAbierto.value = true
}

function abrirEditar(reservacion) {
  editando.value = reservacion
  form.value = {
    nombreCliente: reservacion.nombreCliente                     ?? '',
    telefono:      reservacion.telefono                          ?? '',
    fecha:         reservacion.fecha                             ?? '',
    hora:          normalizarHora(reservacion.hora),
    numPersonas:   reservacion.numPersonas ?? reservacion.personas ?? 1,
    mesa:          reservacion.mesa                              ?? '',
    notas:         reservacion.notas                             ?? '',
  }
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
  editando.value     = null
  form.value         = FORM_VACIO()
}

async function guardar() {
  if (!form.value.nombreCliente.trim() || !form.value.fecha || !form.value.hora) {
    toast.error('Completa los campos obligatorios: cliente, fecha y hora.')
    return
  }
  loadingGuardar.value = true
  try {
    if (editando.value) {
      const { data } = await reservacionService.actualizar(editando.value.id, form.value)
      const idx = reservaciones.value.findIndex(r => r.id === editando.value.id)
      if (idx !== -1) reservaciones.value[idx] = data ?? { ...editando.value, ...form.value }
      toast.success('Reservación actualizada.')
    } else {
      const { data } = await reservacionService.crear(form.value)
      reservaciones.value.unshift(data)
      toast.success('Reservación creada.')
    }
    cerrarModal()
  } catch {
    toast.error('Error al guardar la reservación.')
  } finally {
    loadingGuardar.value = false
  }
}

// ── Helpers de presentación ───────────────────────────────────
function badgeClass(estado) {
  const e = estado?.toUpperCase()
  if (e === 'CONFIRMADA')  return 'status-pill--ok'
  if (e === 'CANCELADA')   return 'status-pill--danger'
  if (e === 'COMPLETADA')  return 'res-badge--completada'
  return 'status-pill--pending'
}

function formatFecha(fecha) {
  if (!fecha) return '—'
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Reservaciones</h1>
        <p class="page-subtitle">Gestión de reservas del restaurante</p>
      </div>
      <button class="btn btn-primary" @click="abrirCrear">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nueva reservación
      </button>
    </div>

    <!-- Filtros -->
    <div class="filtros-wrap">
      <div class="filtros-tabs">
        <button
          v-for="e in ESTADOS"
          :key="e"
          class="btn btn-sm"
          :class="filtroEstado === e ? 'btn-primary' : 'btn-ghost'"
          @click="filtroEstado = e"
        >{{ e }}</button>
      </div>

      <div class="filtros-fecha">
        <input
          v-model="filtroFecha"
          type="date"
          class="form-input form-input--sm"
          @change="aplicarFiltroFecha"
        />
        <button v-if="filtroFecha" class="btn btn-ghost btn-sm" @click="limpiarFecha">
          Limpiar fecha
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando reservaciones…</span>
    </div>

    <!-- Vacío -->
    <div v-else-if="reservacionesFiltradas.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
      <p class="text-muted text-sm">No hay reservaciones para los filtros seleccionados.</p>
      <button class="btn btn-outline btn-sm" @click="abrirCrear">Crear la primera</button>
    </div>

    <!-- Tabla -->
    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Teléfono</th>
            <th>Fecha</th>
            <th>Hora</th>
            <th>Personas</th>
            <th>Mesa</th>
            <th>Estado</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in reservacionesFiltradas" :key="r.id">
            <td class="font-medium">{{ r.nombreCliente }}</td>
            <td class="text-muted text-sm">{{ r.telefono ?? '—' }}</td>
            <td class="text-sm text-muted">{{ formatFecha(r.fecha) }}</td>
            <td class="text-sm">{{ r.hora ?? '—' }}</td>
            <td class="text-sm text-center">{{ r.numPersonas ?? r.personas ?? '—' }}</td>
            <td class="text-sm">{{ r.mesa ?? '—' }}</td>
            <td>
              <span class="status-pill" :class="badgeClass(r.estado)">
                {{ r.estado ?? '—' }}
              </span>
            </td>
            <td>
              <div class="acciones">
                <button
                  class="btn btn-ghost btn-sm"
                  title="Editar"
                  @click="abrirEditar(r)"
                >Editar</button>

                <select
                  class="estado-select"
                  :value="r.estado"
                  @change="cambiarEstado(r, $event.target.value)"
                >
                  <option v-for="e in ESTADOS_CAMBIO" :key="e" :value="e">{{ e }}</option>
                </select>

                <button
                  class="btn btn-ghost btn-sm btn-icon"
                  style="color:var(--color-danger)"
                  title="Eliminar"
                  @click="eliminar(r)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6"/><path d="M14 11v6"/>
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pagination
      v-if="!loading && totalPages > 1"
      :currentPage="page"
      :totalPages="totalPages"
      @page-change="p => { page = p; cargarReservaciones() }"
    />

    <!-- ── Modal crear / editar ──────────────────────────────── -->
    <div v-if="modalAbierto" class="res-overlay" @click.self="cerrarModal">
      <div class="res-modal">
        <div class="res-header">
          <h2 class="res-title">{{ editando ? 'Editar reservación' : 'Nueva reservación' }}</h2>
          <button class="btn btn-ghost btn-icon" @click="cerrarModal">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="res-body">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Nombre del cliente <span class="req">*</span></label>
              <input v-model="form.nombreCliente" type="text" class="form-input" placeholder="Nombre completo" />
            </div>

            <div class="form-group">
              <label class="form-label">Teléfono</label>
              <input v-model="form.telefono" type="tel" class="form-input" placeholder="Ej. 55 1234 5678" />
            </div>

            <div class="form-group">
              <label class="form-label">Fecha <span class="req">*</span></label>
              <input v-model="form.fecha" type="date" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Hora <span class="req">*</span></label>
              <input v-model="form.hora" type="time" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Número de personas</label>
              <input v-model.number="form.numPersonas" type="number" min="1" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Mesa</label>
              <input v-model="form.mesa" type="text" class="form-input" placeholder="Ej. Mesa 4, Terraza…" />
            </div>
          </div>

          <div class="form-group" style="margin-top:0">
            <label class="form-label">Notas</label>
            <textarea
              v-model="form.notas"
              class="form-input"
              rows="3"
              placeholder="Alergias, ocasión especial, preferencias…"
              style="resize:vertical"
            />
          </div>
        </div>

        <div class="res-footer">
          <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
          <button class="btn btn-primary" :disabled="loadingGuardar" @click="guardar">
            <span v-if="loadingGuardar" class="spinner" />
            <span v-else>{{ editando ? 'Guardar cambios' : 'Crear reservación' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Filtros */
.filtros-wrap {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
  align-items: center;
}

.filtros-tabs {
  display: flex;
  gap: 0.375rem;
  flex-wrap: wrap;
}

.filtros-fecha {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-left: auto;
}

.form-input--sm {
  padding: 0.375rem 0.625rem;
  font-size: 0.875rem;
  height: auto;
}

/* Estado vacío */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 3rem 1rem;
  text-align: center;
}

/* Acciones de fila */
.acciones {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
}

.estado-select {
  font-size: 0.8125rem;
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  transition: border-color 0.15s;
}

.estado-select:focus {
  outline: none;
  border-color: var(--color-primary);
}

/* Badge completada */
.res-badge--completada {
  background: #e5e7eb;
  color: #6b7280;
}

/* Modal */
.res-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.res-modal {
  background: var(--color-surface, #fff);
  border-radius: var(--radius-lg, 12px);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  width: min(620px, 95vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.res-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.res-title {
  font-family: var(--font-heading);
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
}

.res-body {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.res-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

/* Form grid 2 columnas */
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

@media (max-width: 480px) {
  .form-grid { grid-template-columns: 1fr; }
}

.req {
  color: var(--color-danger);
}
</style>