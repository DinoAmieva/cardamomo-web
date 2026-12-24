<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useOrdenStore } from '@/stores/ordenStore'
import { productoService } from '@/services/api'

const router     = useRouter()
const toast      = useToast()
const ordenStore = useOrdenStore()

const productos      = ref([])
const loadingInit    = ref(false)
const loadingGuardar = ref(false)

const zona       = ref('')
const numeroMesa = ref('')
const busqueda   = ref('')

const ZONAS = ['BARRA', 'INTERIOR', 'JARDÍN', 'SALÓN', 'TERRAZA']
const items   = ref([])  // [{ producto, productoId, cantidad, precioUnitario }]

// ── Carga inicial ─────────────────────────────────────────────
onMounted(async () => {
  loadingInit.value = true
  try {
    const { data } = await productoService.getAll()
    productos.value = data
  } catch (e) {
    console.error('NuevaOrden init:', e)
    toast.error('Error al cargar los productos.')
  } finally {
    loadingInit.value = false
  }
})

// ── Búsqueda de productos ─────────────────────────────────────
const productosFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return productos.value
  return productos.value.filter(p =>
    p.nombre.toLowerCase().includes(q) ||
    p.categoria?.nombre?.toLowerCase().includes(q)
  )
})

function agregarProducto(producto) {
  const existente = items.value.find(i => i.productoId === producto.id)
  if (existente) {
    existente.cantidad++
  } else {
    items.value.push({
      producto,
      productoId:     producto.id,
      cantidad:       1,
      precioUnitario: producto.precio ?? 0,
    })
  }
  busqueda.value = ''
}

function quitarItem(index) {
  items.value.splice(index, 1)
}

function incrementar(item) {
  item.cantidad++
}

function decrementar(item) {
  if (item.cantidad > 1) {
    item.cantidad--
  } else {
    items.value.splice(items.value.indexOf(item), 1)
  }
}

// ── Total ─────────────────────────────────────────────────────
const total = computed(() =>
  items.value.reduce((sum, i) => sum + i.precioUnitario * i.cantidad, 0)
)

function formatCurrency(val) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val)
}

// ── Guardar ───────────────────────────────────────────────────
async function confirmarOrden() {
  if (items.value.length === 0) return
  loadingGuardar.value = true
  try {
    const payload = {
      zona:       zona.value       || null,
      numeroMesa: numeroMesa.value.trim() || null,
      items: items.value.map(i => ({
        productoId: i.productoId,
        cantidad:   i.cantidad,
      })),
    }
    await ordenStore.crearOrden(payload)
    router.push('/ordenes')
  } catch (e) {
    console.error('confirmarOrden:', e)
    toast.error('Error al registrar la orden. Intenta de nuevo.')
  } finally {
    loadingGuardar.value = false
  }
}

function cancelar() {
  router.push('/ordenes')
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Nueva orden</h1>
        <p class="page-subtitle">Registra un pedido</p>
      </div>
      <button class="btn btn-ghost" @click="cancelar">Volver a órdenes</button>
    </div>

    <div v-if="loadingInit" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando productos…</span>
    </div>

    <div v-else class="orden-layout">

      <!-- Panel izquierdo: buscador + catálogo -->
      <div class="panel-catalogo">
        <div class="card">
          <div class="card-header">
            <h3>Productos</h3>
          </div>
          <div class="card-body" style="padding-top:0.5rem">
            <div class="form-group" style="margin-bottom:0.75rem">
              <input
                v-model="busqueda"
                type="text"
                class="form-input"
                placeholder="Buscar producto…"
                autofocus
              />
            </div>

            <div v-if="productosFiltrados.length === 0" class="text-muted text-sm" style="padding:1rem 0;text-align:center">
              Sin resultados.
            </div>

            <ul v-else class="producto-list">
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
            </ul>
          </div>
        </div>
      </div>

      <!-- Panel derecho: orden -->
      <div class="panel-orden">
        <div class="card">
          <div class="card-header">
            <h3>Orden</h3>
          </div>
          <div class="card-body">

            <!-- Zona -->
            <div class="form-group">
              <label class="form-label">Zona</label>
              <select v-model="zona" class="form-input">
                <option value="">— Sin zona —</option>
                <option v-for="z in ZONAS" :key="z" :value="z">{{ z }}</option>
              </select>
            </div>

            <!-- Número de mesa -->
            <div class="form-group">
              <label class="form-label">Número / identificador de mesa</label>
              <input
                v-model="numeroMesa"
                type="text"
                class="form-input"
                placeholder="Ej. 4, VIP, Barra 2"
              />
            </div>

            <!-- Lista de items -->
            <div v-if="items.length === 0" class="empty-items">
              <p class="text-muted text-sm">Selecciona productos del catálogo.</p>
            </div>

            <ul v-else class="items-list">
              <li v-for="(item, index) in items" :key="item.productoId" class="item-row">
                <div class="item-info">
                  <span class="font-medium">{{ item.producto.nombre }}</span>
                  <span class="text-xs text-muted">{{ formatCurrency(item.precioUnitario) }} c/u</span>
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
                <span class="item-subtotal">{{ formatCurrency(item.precioUnitario * item.cantidad) }}</span>
                <button
                  class="btn btn-ghost btn-sm btn-icon"
                  style="color:var(--color-danger)"
                  title="Quitar"
                  @click="quitarItem(index)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </li>
            </ul>
          </div>

          <!-- Total + confirmar -->
          <div class="orden-footer">
            <div class="total-row">
              <span class="total-label">Total</span>
              <span class="total-value">{{ formatCurrency(total) }}</span>
            </div>
            <div class="footer-actions">
              <button class="btn btn-ghost" @click="cancelar">Cancelar</button>
              <button
                class="btn btn-primary"
                :disabled="items.length === 0 || loadingGuardar"
                @click="confirmarOrden"
              >
                <span v-if="loadingGuardar" class="spinner" />
                <span v-else>Confirmar orden</span>
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.orden-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

@media (max-width: 768px) {
  .orden-layout {
    grid-template-columns: 1fr;
  }
}

/* Catálogo */
.producto-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-height: 420px;
  overflow-y: auto;
}

.producto-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.6rem 0.75rem;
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
  margin-left: 0.75rem;
}

/* Items de la orden */
.empty-items {
  padding: 1.5rem 0;
  text-align: center;
}

.items-list {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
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
  font-size: 0.9rem;
}

.item-subtotal {
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  min-width: 5rem;
  text-align: right;
}

/* Footer orden */
.orden-footer {
  border-top: 1px solid var(--color-border);
  padding: 1.25rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.total-label {
  font-size: 0.9rem;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.total-value {
  font-family: var(--font-heading);
  font-size: 1.75rem;
  color: var(--color-text);
}

.footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}
</style>