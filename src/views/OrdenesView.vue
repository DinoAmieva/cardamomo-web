<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { useOrdenStore } from '@/stores/ordenStore'
import { ordenService, productoService } from '@/services/api'
import Pagination from '@/components/ui/Pagination.vue'

const toast      = useToast()
const ordenStore = useOrdenStore()

const ESTADOS = ['Todas', 'Pendiente', 'Entregada', 'Cancelada']
const filtroEstado = ref('Todas')
const page         = ref(1)

onMounted(() => cargarOrdenes())

function cargarOrdenes() {
  const params = {
    ...(filtroEstado.value !== 'Todas' ? { estado: filtroEstado.value } : {}),
    page: page.value - 1,
    size: 20,
  }
  ordenStore.fetchOrdenes(params)
}

function cambiarFiltro(estado) {
  filtroEstado.value = estado
  page.value = 1
  cargarOrdenes()
}

const ordenes    = computed(() => ordenStore.ordenes)
const totalPages = computed(() => ordenStore.totalPages)

function estadoClass(estado) {
  const e = estado?.toUpperCase()
  if (e === 'ENTREGADA') return 'status-pill--ok'
  if (e === 'CANCELADA') return 'status-pill--danger'
  return 'status-pill--pending'
}

function formatCurrency(val) {
  if (val == null) return '—'
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val)
}

function mesaLabel(orden) {
  if (orden.zona || orden.numeroMesa) {
    return [orden.zona, orden.numeroMesa].filter(Boolean).join(' · ')
  }
  return orden.mesa ?? orden.identificador ?? `Orden #${orden.id}`
}

function formatFecha(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso))
}

async function cambiarEstado(orden, nuevoEstado) {
  try {
    await ordenService.updateEstado(orden.id, nuevoEstado)
    orden.estado = nuevoEstado
    toast.success(`Orden marcada como ${nuevoEstado.toLowerCase()}.`)
  } catch {
    toast.error('Error al actualizar el estado de la orden.')
  }
}

// ── Modal de edición ──────────────────────────────────────────
const modalAbierto      = ref(false)
const ordenEditando     = ref(null)
const productos         = ref([])
const editItems         = ref([])   // [{ productoId, nombre, precio, cantidad }]
const editBusqueda      = ref('')
const loadingProductos  = ref(false)
const loadingGuardar    = ref(false)
const errorProductos    = ref(false)

const productosFiltrados = computed(() => {
  const q = editBusqueda.value.trim().toLowerCase()
  if (!q) return productos.value
  return productos.value.filter(p =>
    p.nombre.toLowerCase().includes(q) ||
    p.categoria?.nombre?.toLowerCase().includes(q)
  )
})

const editTotal = computed(() =>
  editItems.value.reduce((sum, i) => sum + (i.precio ?? 0) * i.cantidad, 0)
)

async function abrirEditar(orden) {
  console.log('abriendo modal', orden)
  ordenEditando.value    = orden
  editBusqueda.value     = ''
  editItems.value        = []
  errorProductos.value   = false
  loadingProductos.value = true
  modalAbierto.value     = true

  try {
    const { data } = await productoService.getAll()
    productos.value = data

    editItems.value = (orden.items ?? []).map(item => {
      const pid  = item.productoId ?? item.producto?.id
      const prod = data.find(p => p.id === pid)
      return {
        productoId: pid,
        nombre:     prod?.nombre ?? item.producto?.nombre ?? `Producto #${pid}`,
        precio:     prod?.precio ?? item.precioUnitario ?? 0,
        cantidad:   item.cantidad,
      }
    })
  } catch (e) {
    console.error('abrirEditar productos:', e)
    errorProductos.value = true
    toast.error('Error al cargar el catálogo de productos.')
    // No cerrar el modal — el usuario puede reintentar o cerrar manualmente
  } finally {
    loadingProductos.value = false
  }
}

function cerrarModal() {
  modalAbierto.value     = false
  ordenEditando.value    = null
  editItems.value        = []
  productos.value        = []
  errorProductos.value   = false
  loadingProductos.value = false
}

function agregarProducto(producto) {
  const existente = editItems.value.find(i => i.productoId === producto.id)
  if (existente) {
    existente.cantidad++
  } else {
    editItems.value.push({
      productoId: producto.id,
      nombre:     producto.nombre,
      precio:     producto.precio ?? 0,
      cantidad:   1,
    })
  }
  editBusqueda.value = ''
}

function incrementar(item) {
  item.cantidad++
}

function decrementar(item) {
  if (item.cantidad > 1) {
    item.cantidad--
  } else {
    editItems.value.splice(editItems.value.indexOf(item), 1)
  }
}

async function guardarCambios() {
  if (!ordenEditando.value || editItems.value.length === 0) return
  loadingGuardar.value = true
  try {
    const items = editItems.value.map(i => ({
      productoId: i.productoId,
      cantidad:   i.cantidad,
    }))
    await ordenService.updateItems(ordenEditando.value.id, items)
    toast.success('Orden actualizada correctamente.')
    cerrarModal()
    cargarOrdenes()
  } catch {
    toast.error('Error al guardar los cambios.')
  } finally {
    loadingGuardar.value = false
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Órdenes</h1>
        <p class="page-subtitle">Historial de pedidos</p>
      </div>
      <RouterLink to="/ordenes/nueva" class="btn btn-primary">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nueva orden
      </RouterLink>
    </div>

    <!-- Filtros de estado -->
    <div class="filtros-bar">
      <button
        v-for="estado in ESTADOS"
        :key="estado"
        class="btn btn-sm"
        :class="filtroEstado === estado ? 'btn-primary' : 'btn-ghost'"
        @click="cambiarFiltro(estado)"
      >
        {{ estado }}
      </button>
    </div>

    <div v-if="ordenStore.loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando órdenes…</span>
    </div>

    <div v-else-if="ordenes.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
        <rect x="9" y="3" width="6" height="4" rx="1"/>
        <line x1="9" y1="12" x2="15" y2="12"/>
        <line x1="9" y1="16" x2="13" y2="16"/>
      </svg>
      <p class="text-muted text-sm">
        {{ filtroEstado === 'Todas' ? 'No hay órdenes registradas.' : `No hay órdenes con estado "${filtroEstado}".` }}
      </p>
      <RouterLink to="/ordenes/nueva" class="btn btn-outline btn-sm">Crear la primera</RouterLink>
    </div>

    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>#</th>
            <th>Mesa / ID</th>
            <th>Fecha</th>
            <th>Productos</th>
            <th>Total</th>
            <th>Estado</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="orden in ordenes" :key="orden.id">
            <td class="text-muted text-sm">{{ orden.id }}</td>
            <td class="font-medium">{{ mesaLabel(orden) }}</td>
            <td class="text-sm text-muted">{{ formatFecha(orden.fecha) }}</td>
            <td class="text-sm text-muted">
              <span v-if="orden.items?.length">
                {{ orden.items.length }} {{ orden.items.length === 1 ? 'producto' : 'productos' }}
              </span>
              <span v-else>—</span>
            </td>
            <td class="font-medium">{{ formatCurrency(orden.total) }}</td>
            <td>
              <span class="status-pill" :class="estadoClass(orden.estado)">
                {{ orden.estado ?? '—' }}
              </span>
            </td>
            <td>
              <div class="actions" v-if="orden.estado?.toUpperCase() === 'PENDIENTE'">
                <button
                  class="btn btn-sm btn-ghost"
                  title="Editar orden"
                  @click="abrirEditar(orden)"
                >
                  Editar
                </button>
                <button
                  class="btn btn-sm btn-outline"
                  style="color:var(--color-primary);border-color:var(--color-primary)"
                  title="Marcar como entregada"
                  @click="cambiarEstado(orden, 'Entregada')"
                >
                  Entregar
                </button>
                <button
                  class="btn btn-sm btn-outline"
                  style="color:var(--color-danger);border-color:var(--color-danger)"
                  title="Cancelar orden"
                  @click="cambiarEstado(orden, 'Cancelada')"
                >
                  Cancelar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pagination
      v-if="!ordenStore.loading && totalPages > 1"
      :currentPage="page"
      :totalPages="totalPages"
      @page-change="p => { page = p; cargarOrdenes() }"
    />

    <!-- ── Modal editar orden ──────────────────────────────── -->
    <div v-if="modalAbierto" class="edit-overlay" @click.self="cerrarModal">
      <div class="edit-modal">
        <div class="edit-header">
          <h2 class="edit-title">
            Editar orden
            <span class="text-muted" style="font-weight:400;font-size:0.9rem">
              — {{ ordenEditando?.mesa ?? `#${ordenEditando?.id}` }}
            </span>
          </h2>
          <button class="btn btn-ghost btn-icon" @click="cerrarModal">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div v-if="loadingProductos" class="loading-state" style="padding:3rem">
          <span class="spinner spinner--lg" />
          <span>Cargando productos…</span>
        </div>

        <div v-else-if="errorProductos" class="loading-state" style="padding:3rem;flex-direction:column;gap:1rem">
          <p class="text-muted text-sm">No se pudo cargar el catálogo.</p>
          <button class="btn btn-outline btn-sm" @click="abrirEditar(ordenEditando)">Reintentar</button>
        </div>

        <div v-else class="edit-body modal-editar-layout">

          <!-- Catálogo -->
          <div class="editar-catalogo">
            <p class="section-label">Agregar productos</p>
            <div class="form-group" style="margin-bottom:0.75rem">
              <input
                v-model="editBusqueda"
                type="text"
                class="form-input"
                placeholder="Buscar producto…"
              />
            </div>
            <ul class="producto-list">
              <li
                v-for="producto in productosFiltrados"
                :key="producto.id"
                class="producto-item"
                @click="agregarProducto(producto)"
              >
                <div>
                  <span class="font-medium">{{ producto.nombre }}</span>
                  <span v-if="producto.categoria" class="text-xs text-muted" style="display:block">
                    {{ producto.categoria.nombre }}
                  </span>
                </div>
                <span class="producto-precio">{{ formatCurrency(producto.precio ?? 0) }}</span>
              </li>
              <li v-if="productosFiltrados.length === 0" class="text-muted text-sm" style="padding:0.75rem 0;text-align:center">
                Sin resultados.
              </li>
            </ul>
          </div>

          <!-- Items seleccionados -->
          <div class="editar-items">
            <p class="section-label">Items de la orden</p>

            <div v-if="editItems.length === 0" class="empty-items">
              <p class="text-muted text-sm">Sin productos. Selecciona del catálogo.</p>
            </div>

            <ul v-else class="items-list">
              <li v-for="item in editItems" :key="item.productoId" class="item-row">
                <div class="item-info">
                  <span class="font-medium">{{ item.nombre }}</span>
                  <span class="text-xs text-muted">{{ formatCurrency(item.precio) }} c/u</span>
                </div>
                <div class="item-controls">
                  <button class="btn btn-ghost btn-sm btn-icon" @click="decrementar(item)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </button>
                  <span class="item-cantidad">{{ item.cantidad }}</span>
                  <button class="btn btn-ghost btn-sm btn-icon" @click="incrementar(item)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </button>
                </div>
                <span class="item-subtotal">{{ formatCurrency(item.precio * item.cantidad) }}</span>
              </li>
            </ul>

            <div class="editar-total">
              <span class="text-muted" style="font-size:0.875rem">Total estimado</span>
              <span class="total-value">{{ formatCurrency(editTotal) }}</span>
            </div>
          </div>
        </div>

        <div class="edit-footer" v-if="!loadingProductos">
          <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
          <button
            class="btn btn-primary"
            :disabled="editItems.length === 0 || loadingGuardar"
            @click="guardarCambios"
          >
            <span v-if="loadingGuardar" class="spinner" />
            <span v-else>Guardar cambios</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filtros-bar {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 3rem 1rem;
  text-align: center;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.375rem;
}

/* ── Overlay + modal (sin Teleport, estilos locales) ── */
.edit-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.edit-modal {
  background: var(--color-surface, #fff);
  border-radius: var(--radius-lg, 12px);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  width: min(860px, 95vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.edit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.edit-title {
  font-family: var(--font-heading);
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
}

.edit-body {
  flex: 1;
  overflow-y: auto;
}

.edit-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

.modal-editar-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  padding: 1.5rem;
}

@media (max-width: 640px) {
  .modal-editar-layout {
    grid-template-columns: 1fr;
  }
}

.section-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  margin-bottom: 0.625rem;
}

/* Catálogo */
.producto-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-height: 340px;
  overflow-y: auto;
}

.producto-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0.625rem;
  border-radius: var(--radius);
  cursor: pointer;
  transition: background 0.15s;
}

.producto-item:hover {
  background: var(--color-surface-hover);
}

.producto-precio {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-muted);
  white-space: nowrap;
  margin-left: 0.5rem;
}

/* Items seleccionados */
.editar-items {
  display: flex;
  flex-direction: column;
}

.empty-items {
  padding: 1rem 0;
  text-align: center;
}

.items-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  max-height: 300px;
  overflow-y: auto;
}

.item-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.item-info .font-medium {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-controls {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.item-cantidad {
  min-width: 1.5rem;
  text-align: center;
  font-weight: 600;
}

.item-subtotal {
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  min-width: 4.5rem;
  text-align: right;
}

.editar-total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-top: 1px solid var(--color-border);
  padding-top: 0.875rem;
  margin-top: 0.875rem;
}

.total-value {
  font-family: var(--font-heading);
  font-size: 1.5rem;
  color: var(--color-text);
}
</style>