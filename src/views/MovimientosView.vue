<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { insumoService, stockService } from '@/services/api'
import Pagination from '@/components/ui/Pagination.vue'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()

const insumoId    = route.params.id
const insumo      = ref(null)
const movimientos = ref([])
const loading     = ref(false)
const page        = ref(1)
const totalPages  = ref(1)

async function cargarMovimientos() {
  loading.value = true
  try {
    const { data } = await stockService.getMovimientos(insumoId, { page: page.value - 1, size: 20 })
    if (data && typeof data === 'object' && 'content' in data) {
      movimientos.value = data.content
      totalPages.value  = data.totalPages ?? 1
    } else {
      movimientos.value = Array.isArray(data) ? data : []
      totalPages.value  = 1
    }
  } catch {
    toast.error('Error al cargar los movimientos.')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const { data } = await insumoService.getById(insumoId)
    insumo.value = data
  } catch {
    toast.error('Error al cargar el insumo.')
    loading.value = false
    return
  }
  await cargarMovimientos()
})

function tipoClass(tipo) {
  const t = tipo?.toUpperCase()
  if (t === 'ENTRADA') return 'status-pill--ok'
  if (t === 'SALIDA')  return 'status-pill--warning'
  return 'status-pill--pending'
}

function formatFecha(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso))
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Movimientos de stock</h1>
        <p v-if="insumo" class="page-subtitle">{{ insumo.nombre }}</p>
      </div>
      <button class="btn btn-ghost" @click="router.push('/insumos')">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"/>
          <polyline points="12 19 5 12 12 5"/>
        </svg>
        Volver a insumos
      </button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando movimientos…</span>
    </div>

    <div v-else-if="movimientos.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
      <p class="text-muted text-sm">Este insumo no tiene movimientos registrados.</p>
    </div>

    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Tipo</th>
            <th>Cantidad</th>
            <th>Proveedor</th>
            <th>Descripción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(mov, i) in movimientos" :key="mov.id ?? i">
            <td class="text-sm text-muted">{{ formatFecha(mov.fecha ?? mov.creadoEn ?? mov.createdAt) }}</td>
            <td>
              <span class="status-pill" :class="tipoClass(mov.tipo)">
                {{ mov.tipo ?? '—' }}
              </span>
            </td>
            <td class="font-medium">
              {{ mov.cantidad }}
              <span class="text-xs text-muted">{{ insumo?.unidadMedida?.abreviatura ?? '' }}</span>
            </td>
            <td class="text-sm text-muted">{{ mov.proveedor?.nombre ?? '—' }}</td>
            <td class="text-sm text-muted">{{ mov.descripcion ?? mov.nota ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pagination
      v-if="!loading && totalPages > 1"
      :currentPage="page"
      :totalPages="totalPages"
      @page-change="p => { page = p; cargarMovimientos() }"
    />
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
</style>