<script setup>
import { onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useProductoStore } from '@/stores/productoStore'
import { useAuthStore } from '@/stores/authStore'
import { useConfirm } from '@/composables/useConfirm'

const router        = useRouter()
const toast         = useToast()
const productoStore = useProductoStore()
const authStore     = useAuthStore()
const { confirm }   = useConfirm()

onMounted(() => productoStore.fetchProductos())

const productos = computed(() => productoStore.productos)

function margen(producto) {
  if (!producto.precio || !producto.costo) return null
  return ((producto.precio - producto.costo) / producto.precio) * 100
}

function margenClass(pct) {
  if (pct === null) return 'status-pill--pending'
  if (pct < 20)    return 'status-pill--danger'
  if (pct < 40)    return 'status-pill--warning'
  return 'status-pill--ok'
}

function formatCurrency(val) {
  if (val == null) return '—'
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val)
}

async function eliminar(producto) {
  const ok = await confirm({
    title:        'Eliminar producto',
    message:      `¿Eliminar "${producto.nombre}"? Esta acción no se puede deshacer.`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await productoStore.eliminarProducto(producto.id)
  } catch (e) {
    console.error('eliminarProducto:', e)
    toast.error('Error al eliminar el producto.')
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Productos</h1>
        <p class="page-subtitle">Catálogo de productos del menú</p>
      </div>
      <RouterLink v-if="authStore.isAdmin" to="/productos/nuevo" class="btn btn-primary">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Agregar producto
      </RouterLink>
    </div>

    <div v-if="productoStore.loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando productos…</span>
    </div>

    <div v-else-if="productos.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
        <line x1="3" y1="6" x2="21" y2="6"/>
        <path d="M16 10a4 4 0 0 1-8 0"/>
      </svg>
      <p class="text-muted text-sm">No hay productos registrados.</p>
      <RouterLink to="/productos/nuevo" class="btn btn-outline btn-sm">Agregar el primero</RouterLink>
    </div>

    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Precio</th>
            <th>Costo</th>
            <th>Margen</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="producto in productos" :key="producto.id">
            <td>
              <span class="font-medium">{{ producto.nombre }}</span>
              <span v-if="producto.descripcion" class="text-xs text-muted" style="display:block">
                {{ producto.descripcion }}
              </span>
            </td>
            <td class="text-sm text-muted">{{ producto.categoria?.nombre ?? '—' }}</td>
            <td class="font-medium">{{ formatCurrency(producto.precio) }}</td>
            <td class="text-sm text-muted">{{ formatCurrency(producto.costo) }}</td>
            <td>
              <template v-if="margen(producto) !== null">
                <span class="status-pill" :class="margenClass(margen(producto))">
                  {{ margen(producto).toFixed(1) }}%
                </span>
              </template>
              <span v-else class="text-muted text-xs">—</span>
            </td>
            <td>
              <div class="actions">
                <!-- Editar -->
                <RouterLink
                  v-if="authStore.isAdmin"
                  :to="`/productos/${producto.id}/editar`"
                  class="btn btn-ghost btn-sm btn-icon"
                  title="Editar"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </RouterLink>
                <!-- Ver receta -->
                <RouterLink
                  :to="`/productos/${producto.id}/receta`"
                  class="btn btn-ghost btn-sm btn-icon"
                  title="Ver receta"
                  style="color:var(--color-primary)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                  </svg>
                </RouterLink>
                <!-- Eliminar -->
                <button
                  v-if="authStore.isAdmin"
                  class="btn btn-ghost btn-sm btn-icon"
                  title="Eliminar"
                  style="color:var(--color-danger)"
                  @click="eliminar(producto)"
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
  </div>
</template>

<style scoped>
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
  gap: 0.25rem;
}
</style>