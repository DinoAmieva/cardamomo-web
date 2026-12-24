<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useInsumoStore } from '@/stores/insumoStore'
import { useAuthStore } from '@/stores/authStore'
import { categoriaService, stockService, proveedorService } from '@/services/api'
import { useConfirm } from '@/composables/useConfirm'

const router      = useRouter()
const toast       = useToast()
const insumoStore = useInsumoStore()
const authStore   = useAuthStore()
const { confirm } = useConfirm()

const busqueda        = ref('')
const categoriaActiva = ref(null)
const areaActiva      = ref(null)
const soloAlertas     = ref(false)
const categorias      = ref([])

const AREAS_ALMACEN = ['COCINA', 'ALMACÉN', 'BARRA', 'DECORACIÓN', 'EVENTOS', 'VITRINA', 'LIMPIEZA', 'COMPOSTABLES']

// Modal entrada de stock
const modalEntrada    = ref(false)
const insumoEntrada   = ref(null)
const cantidadEntrada = ref('')
const notaEntrada     = ref('')
const proveedorEntrada = ref('')
const loadingEntrada  = ref(false)
const proveedores     = ref([])

// ── Carga inicial ─────────────────────────────────────────────
onMounted(async () => {
  await Promise.all([
    insumoStore.fetchInsumos(),
    insumoStore.fetchAlertas(),
    cargarCategorias(),
    cargarProveedores(),
  ])
})

async function cargarCategorias() {
  try {
    const { data } = await categoriaService.getAll()
    categorias.value = data
  } catch (e) {
    console.error('cargarCategorias:', e)
  }
}

async function cargarProveedores() {
  try {
    const { data } = await proveedorService.getActivos()
    proveedores.value = Array.isArray(data) ? data : (data?.content ?? [])
  } catch {
    // proveedores opcional — no bloquear la vista si falla
  }
}

// ── Filtros ───────────────────────────────────────────────────
const insumosFiltrados = computed(() => {
  const alertasIds = new Set(insumoStore.alertas.map(a => a.id))
  return insumoStore.insumos.filter(insumo => {
    if (busqueda.value && !insumo.nombre?.toLowerCase().includes(busqueda.value.toLowerCase())) return false
    if (categoriaActiva.value && insumo.categoria?.id !== categoriaActiva.value) return false
    if (areaActiva.value && insumo.areaAlmacen !== areaActiva.value) return false
    if (soloAlertas.value && !alertasIds.has(insumo.id)) return false
    return true
  })
})

function toggleCategoria(id) {
  categoriaActiva.value = categoriaActiva.value === id ? null : id
}

// ── Stock bar ─────────────────────────────────────────────────
function stockPct(insumo) {
  if (!insumo.stockMinimo || insumo.stockMinimo === 0) return 100
  const pct = (insumo.stockActual / (insumo.stockMinimo * 2)) * 100
  return Math.min(pct, 100)
}

function stockFillClass(insumo) {
  if (!insumo.stockActual || insumo.stockActual <= 0)      return 'stock-bar__fill--danger'
  if (insumo.stockActual <= insumo.stockMinimo)             return 'stock-bar__fill--warning'
  return 'stock-bar__fill--ok'
}

function stockPillClass(insumo) {
  if (!insumo.stockActual || insumo.stockActual <= 0)      return 'status-pill--danger'
  if (insumo.stockActual <= insumo.stockMinimo)             return 'status-pill--warning'
  return 'status-pill--ok'
}

function stockPillLabel(insumo) {
  if (!insumo.stockActual || insumo.stockActual <= 0) return 'Sin stock'
  if (insumo.stockActual <= insumo.stockMinimo)        return 'Bajo'
  return 'OK'
}

// ── Acciones ──────────────────────────────────────────────────
function irANuevo() {
  router.push('/insumos/nuevo')
}

function irAEditar(id) {
  router.push(`/insumos/${id}/editar`)
}

function abrirModalEntrada(insumo) {
  insumoEntrada.value   = insumo
  cantidadEntrada.value = ''
  notaEntrada.value     = ''
  proveedorEntrada.value = ''
  modalEntrada.value    = true
}

function cerrarModalEntrada() {
  modalEntrada.value   = false
  insumoEntrada.value  = null
}

async function confirmarEntrada() {
  if (!cantidadEntrada.value || Number(cantidadEntrada.value) <= 0) return
  loadingEntrada.value = true
  try {
    await stockService.registrarEntrada(insumoEntrada.value.id, {
      cantidad:     Number(cantidadEntrada.value),
      nota:         notaEntrada.value     || undefined,
      proveedorId:  proveedorEntrada.value ? Number(proveedorEntrada.value) : undefined,
    })
    await insumoStore.fetchInsumos()
    await insumoStore.fetchAlertas()
    cerrarModalEntrada()
    toast.success('Entrada de stock registrada.')
  } catch (e) {
    console.error('registrarEntrada:', e)
    toast.error('Error al registrar la entrada. Intenta de nuevo.')
  } finally {
    loadingEntrada.value = false
  }
}

async function eliminar(insumo) {
  const ok = await confirm({
    title:        `Eliminar insumo`,
    message:      `¿Eliminar "${insumo.nombre}"? Esta acción no se puede deshacer.`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await insumoStore.eliminarInsumo(insumo.id)
  } catch (e) {
    console.error('eliminarInsumo:', e)
    toast.error('Error al eliminar el insumo.')
  }
}
</script>

<template>
  <div>
    <!-- Encabezado -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Insumos</h1>
        <p class="page-subtitle">Gestión de inventario de materias primas</p>
      </div>
      <button v-if="authStore.isAdmin" class="btn btn-primary" @click="irANuevo">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Agregar insumo
      </button>
    </div>

    <!-- Barra de filtros -->
    <div class="filters-bar">
      <!-- Búsqueda -->
      <div class="search-wrap">
        <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          v-model="busqueda"
          type="search"
          placeholder="Buscar por nombre…"
          class="form-input search-input"
        />
      </div>

      <!-- Toggle solo alertas -->
      <button
        class="btn btn-sm"
        :class="soloAlertas ? 'btn-primary' : 'btn-outline'"
        @click="soloAlertas = !soloAlertas"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
        Solo alertas
        <span v-if="insumoStore.alertas.length > 0" class="alert-badge">
          {{ insumoStore.alertas.length }}
        </span>
      </button>
    </div>

    <!-- Filtros de categoría -->
    <div v-if="categorias.length > 0" class="category-filters">
      <span class="filter-group-label">Categoría:</span>
      <button
        class="pill-btn"
        :class="{ 'pill-btn--active': categoriaActiva === null }"
        @click="categoriaActiva = null"
      >
        Todas
      </button>
      <button
        v-for="cat in categorias"
        :key="cat.id"
        class="pill-btn"
        :class="{ 'pill-btn--active': categoriaActiva === cat.id }"
        @click="toggleCategoria(cat.id)"
      >
        {{ cat.nombre }}
      </button>
    </div>

    <!-- Filtros de área de almacén -->
    <div class="category-filters">
      <span class="filter-group-label">Área:</span>
      <button
        class="pill-btn"
        :class="{ 'pill-btn--active': areaActiva === null }"
        @click="areaActiva = null"
      >
        Todas
      </button>
      <button
        v-for="area in AREAS_ALMACEN"
        :key="area"
        class="pill-btn"
        :class="{ 'pill-btn--active': areaActiva === area }"
        @click="areaActiva = areaActiva === area ? null : area"
      >
        {{ area }}
      </button>
    </div>

    <!-- Loading -->
    <div v-if="insumoStore.loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando insumos…</span>
    </div>

    <!-- Tabla -->
    <div v-else>
      <div v-if="insumosFiltrados.length === 0" class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
        <p class="text-muted text-sm">No se encontraron insumos con los filtros aplicados.</p>
      </div>

      <div v-else class="table-wrapper">
        <table class="table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Área</th>
              <th>Stock actual</th>
              <th>Nivel</th>
              <th>Mínimo</th>
              <th>Estado</th>
              <th style="text-align:right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="insumo in insumosFiltrados" :key="insumo.id">
              <td>
                <span class="font-medium">{{ insumo.nombre }}</span>
                <span v-if="insumo.descripcion" class="text-xs text-muted" style="display:block">
                  {{ insumo.descripcion }}
                </span>
              </td>
              <td class="text-sm text-muted">{{ insumo.categoria?.nombre ?? '—' }}</td>
              <td class="text-sm text-muted">
                <span v-if="insumo.areaAlmacen" class="status-pill status-pill--pending" style="font-size:0.7rem;padding:1px 7px">
                  {{ insumo.areaAlmacen }}
                </span>
                <span v-else>—</span>
              </td>
              <td class="font-medium">
                {{ insumo.stockActual ?? 0 }}
                <span class="text-xs text-muted">{{ insumo.unidadMedida?.abreviatura ?? '' }}</span>
              </td>
              <td>
                <div class="stock-bar">
                  <div class="stock-bar__track">
                    <div
                      class="stock-bar__fill"
                      :class="stockFillClass(insumo)"
                      :style="{ width: stockPct(insumo) + '%' }"
                    />
                  </div>
                </div>
              </td>
              <td class="text-sm text-muted">
                {{ insumo.stockMinimo ?? 0 }}
                <span class="text-xs">{{ insumo.unidadMedida?.abreviatura ?? '' }}</span>
              </td>
              <td>
                <span class="status-pill" :class="stockPillClass(insumo)">
                  {{ stockPillLabel(insumo) }}
                </span>
              </td>
              <td>
                <div class="actions">
                  <!-- Editar -->
                  <button
                    v-if="authStore.isAdmin"
                    class="btn btn-ghost btn-sm btn-icon"
                    title="Editar"
                    @click="irAEditar(insumo.id)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <!-- Entrada de stock -->
                  <button
                    class="btn btn-ghost btn-sm btn-icon"
                    title="Registrar entrada"
                    style="color:var(--color-primary)"
                    @click="abrirModalEntrada(insumo)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                  </button>
                  <!-- Ver movimientos -->
                  <button
                    class="btn btn-ghost btn-sm btn-icon"
                    title="Ver movimientos"
                    style="color:var(--color-text-muted)"
                    @click="router.push(`/insumos/${insumo.id}/movimientos`)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                    </svg>
                  </button>
                  <!-- Eliminar -->
                  <button
                    v-if="authStore.isAdmin"
                    class="btn btn-ghost btn-sm btn-icon"
                    title="Eliminar"
                    style="color:var(--color-danger)"
                    @click="eliminar(insumo)"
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

      <p class="result-count text-xs text-muted">
        {{ insumosFiltrados.length }} insumo{{ insumosFiltrados.length !== 1 ? 's' : '' }} mostrado{{ insumosFiltrados.length !== 1 ? 's' : '' }}
      </p>
    </div>

    <!-- Modal: Registrar entrada de stock -->
    <Teleport to="body">
      <div v-if="modalEntrada" class="modal-backdrop" @click.self="cerrarModalEntrada">
        <div class="modal">
          <div class="modal-header">
            <h3>Registrar entrada de stock</h3>
            <button class="btn btn-ghost btn-icon" @click="cerrarModalEntrada">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <p class="text-sm text-muted" style="margin-bottom:1.25rem">
              Insumo: <strong>{{ insumoEntrada?.nombre }}</strong><br>
              Stock actual: <strong>{{ insumoEntrada?.stockActual }} {{ insumoEntrada?.unidadMedida?.abreviatura ?? '' }}</strong>
            </p>
            <div class="form-group">
              <label class="form-label required">Cantidad a ingresar</label>
              <input
                v-model="cantidadEntrada"
                type="number"
                min="0.01"
                step="any"
                class="form-input"
                placeholder="0"
                autofocus
              />
            </div>
            <div class="form-group">
              <label class="form-label">Proveedor (opcional)</label>
              <select v-model="proveedorEntrada" class="form-select">
                <option value="">Sin proveedor</option>
                <option v-for="p in proveedores" :key="p.id" :value="p.id">
                  {{ p.nombre }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Nota (opcional)</label>
              <input
                v-model="notaEntrada"
                type="text"
                class="form-input"
                placeholder="Ej. Compra semanal, factura #123…"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" @click="cerrarModalEntrada">Cancelar</button>
            <button
              class="btn btn-primary"
              :disabled="!cantidadEntrada || Number(cantidadEntrada) <= 0 || loadingEntrada"
              @click="confirmarEntrada"
            >
              <span v-if="loadingEntrada" class="spinner" />
              <span v-else>Registrar entrada</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.filters-bar {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  flex: 1;
  min-width: 200px;
  max-width: 360px;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  pointer-events: none;
}

.search-input {
  padding-left: 2.25rem;
}

.alert-badge {
  background-color: var(--color-terracota);
  color: #fff;
  font-size: 0.6875rem;
  font-weight: 700;
  min-width: 16px;
  height: 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  line-height: 1;
}

.category-filters {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.625rem;
}

.category-filters:last-of-type {
  margin-bottom: 1.25rem;
}

.filter-group-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.pill-btn {
  padding: 0.25rem 0.875rem;
  border-radius: 999px;
  border: 1.5px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 0.8125rem;
  cursor: pointer;
  transition: all var(--transition);
}

.pill-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pill-btn--active {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: #FDFAF5;
  font-weight: 500;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.25rem;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 3rem 1rem;
}

.result-count {
  margin-top: 0.75rem;
  text-align: right;
}
</style>