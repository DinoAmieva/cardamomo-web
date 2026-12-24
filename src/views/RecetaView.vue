<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { productoService, insumoService, unidadMedidaService } from '@/services/api'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const id     = route.params.id

const producto      = ref(null)
const ingredientes  = ref([])   // [{ insumoId, insumo, cantidad }]
const insumos       = ref([])
const unidades      = ref([])
const loadingInit   = ref(false)
const loadingGuardar = ref(false)

// Modal agregar ingrediente
const modalAgregar      = ref(false)
const nuevoInsumoId     = ref('')
const nuevaCantidad     = ref('')
const nuevoUnidadId     = ref('')
const errorModal        = ref('')

// ── Carga inicial ─────────────────────────────────────────────
onMounted(async () => {
  loadingInit.value = true
  try {
    const [prodRes, insumosRes, unidadesRes, recetaRes] = await Promise.all([
      productoService.getById(id),
      insumoService.getAll(),
      unidadMedidaService.getAll(),
      productoService.getReceta(id).catch(() => ({ data: [] })),
    ])
    producto.value = prodRes.data
    insumos.value  = insumosRes.data
    unidades.value = unidadesRes.data

    const receta = recetaRes.data ?? []
    ingredientes.value = receta.map(item => ({
      insumoId: item.insumo?.id ?? item.insumoId,
      insumo:   item.insumo ?? insumos.value.find(i => i.id === item.insumoId),
      cantidad: item.cantidad,
    }))
  } catch (e) {
    console.error('RecetaView init:', e)
    toast.error('Error al cargar los datos.')
  } finally {
    loadingInit.value = false
  }
})

// ── Agregar ingrediente ───────────────────────────────────────
function abrirModal() {
  nuevoInsumoId.value = ''
  nuevaCantidad.value = ''
  nuevoUnidadId.value = ''
  errorModal.value    = ''
  modalAgregar.value  = true
}

function onInsumoChange() {
  const insumo = insumos.value.find(i => i.id === Number(nuevoInsumoId.value))
  nuevoUnidadId.value = insumo?.unidadMedida?.id ?? insumo?.unidadMedidaId ?? ''
}

function cerrarModal() {
  modalAgregar.value = false
}

function confirmarAgregar() {
  errorModal.value = ''
  if (!nuevoInsumoId.value)               { errorModal.value = 'Selecciona un insumo.'; return }
  if (!nuevaCantidad.value || Number(nuevaCantidad.value) <= 0) { errorModal.value = 'Ingresa una cantidad válida.'; return }
  if (ingredientes.value.some(i => i.insumoId === Number(nuevoInsumoId.value))) {
    errorModal.value = 'Este insumo ya está en la receta.'
    return
  }

  const insumo = insumos.value.find(i => i.id === Number(nuevoInsumoId.value))
  ingredientes.value.push({
    insumoId:      Number(nuevoInsumoId.value),
    insumo,
    cantidad:      Number(nuevaCantidad.value),
    unidadMedidaId: nuevoUnidadId.value ? Number(nuevoUnidadId.value) : null,
  })
  cerrarModal()
}

function eliminarIngrediente(index) {
  ingredientes.value.splice(index, 1)
}

// ── Guardar receta ────────────────────────────────────────────
async function guardarReceta() {
  loadingGuardar.value = true
  try {
    const payload = ingredientes.value.map(i => ({
      insumoId:       i.insumoId,
      cantidad:       i.cantidad,
      unidadMedidaId: i.unidadMedidaId ?? null,
    }))
    await productoService.updateReceta(id, payload)
    router.push('/productos')
  } catch (e) {
    console.error('guardarReceta:', e)
    toast.error('Error al guardar la receta. Intenta de nuevo.')
  } finally {
    loadingGuardar.value = false
  }
}

function cancelar() {
  router.push('/productos')
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Receta</h1>
        <p v-if="producto" class="page-subtitle">{{ producto.nombre }}</p>
      </div>
      <button class="btn btn-ghost" @click="cancelar">Volver a productos</button>
    </div>

    <div v-if="loadingInit" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando receta…</span>
    </div>

    <div v-else class="receta-layout">
      <!-- Lista de ingredientes -->
      <div class="card">
        <div class="card-header">
          <h3>Ingredientes</h3>
          <button class="btn btn-outline btn-sm" @click="abrirModal">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Agregar ingrediente
          </button>
        </div>

        <div v-if="ingredientes.length === 0" class="empty-receta">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
            <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
          </svg>
          <p class="text-muted text-sm">Esta receta no tiene ingredientes todavía.</p>
          <button class="btn btn-outline btn-sm" @click="abrirModal">Agregar el primero</button>
        </div>

        <div v-else>
          <table class="table">
            <thead>
              <tr>
                <th>Insumo</th>
                <th>Categoría</th>
                <th>Cantidad</th>
                <th>Unidad</th>
                <th style="text-align:right">Quitar</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in ingredientes" :key="item.insumoId">
                <td class="font-medium">{{ item.insumo?.nombre ?? `Insumo #${item.insumoId}` }}</td>
                <td class="text-sm text-muted">{{ item.insumo?.categoria?.nombre ?? '—' }}</td>
                <td>
                  <input
                    v-model="item.cantidad"
                    type="number"
                    min="0.01"
                    step="any"
                    class="form-input cantidad-input"
                  />
                </td>
                <td class="text-sm text-muted">{{ item.insumo?.unidadMedida?.abreviatura ?? '—' }}</td>
                <td style="text-align:right">
                  <button
                    class="btn btn-ghost btn-sm btn-icon"
                    style="color:var(--color-danger)"
                    title="Quitar ingrediente"
                    @click="eliminarIngrediente(index)"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="card-footer">
          <button class="btn btn-ghost" @click="cancelar">Cancelar</button>
          <button
            class="btn btn-primary"
            :disabled="loadingGuardar"
            @click="guardarReceta"
          >
            <span v-if="loadingGuardar" class="spinner" />
            <span v-else>Guardar receta</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal: Agregar ingrediente -->
    <Teleport to="body">
      <div v-if="modalAgregar" class="modal-backdrop" @click.self="cerrarModal">
        <div class="modal">
          <div class="modal-header">
            <h3>Agregar ingrediente</h3>
            <button class="btn btn-ghost btn-icon" @click="cerrarModal">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label required">Insumo</label>
              <select
                v-model="nuevoInsumoId"
                class="form-select"
                :class="{ error: errorModal && !nuevoInsumoId }"
                @change="onInsumoChange"
              >
                <option value="" disabled>Seleccionar insumo…</option>
                <option
                  v-for="insumo in insumos"
                  :key="insumo.id"
                  :value="insumo.id"
                  :disabled="ingredientes.some(i => i.insumoId === insumo.id)"
                >
                  {{ insumo.nombre }}
                  <template v-if="insumo.unidadMedida"> ({{ insumo.unidadMedida.abreviatura }})</template>
                </option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Unidad de medida</label>
              <select v-model="nuevoUnidadId" class="form-select">
                <option value="">Sin especificar</option>
                <option v-for="u in unidades" :key="u.id" :value="u.id">
                  {{ u.nombre }}<template v-if="u.abreviatura"> ({{ u.abreviatura }})</template>
                </option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label required">Cantidad</label>
              <input
                v-model="nuevaCantidad"
                type="number"
                min="0.01"
                step="any"
                class="form-input"
                :class="{ error: errorModal && !nuevaCantidad }"
                placeholder="0"
                autofocus
              />
            </div>
            <p v-if="errorModal" class="form-error">{{ errorModal }}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
            <button class="btn btn-primary" @click="confirmarAgregar">Agregar</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.receta-layout {
  max-width: 800px;
}

.empty-receta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 2.5rem 1rem;
  text-align: center;
}

.cantidad-input {
  width: 90px;
  padding: 0.25rem 0.5rem;
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1.25rem 1.5rem;
  border-top: 1px solid var(--color-border);
}
</style>