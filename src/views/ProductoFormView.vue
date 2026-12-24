<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useProductoStore } from '@/stores/productoStore'
import { productoService, categoriaService } from '@/services/api'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const productoStore = useProductoStore()

const esEdicion  = computed(() => !!route.params.id)
const titulo     = computed(() => esEdicion.value ? 'Editar producto' : 'Nuevo producto')

const categorias     = ref([])
const loadingInit    = ref(false)
const loadingGuardar = ref(false)
const errores        = ref({})

const AREAS_PRODUCCION = ['COCINA', 'BARRA']

const form = ref({
  nombre:          '',
  descripcion:     '',
  precio:          '',
  costo:           '',
  categoriaId:     '',
  areaProduccion:  '',
})

const margenPreview = computed(() => {
  const precio = Number(form.value.precio)
  const costo  = Number(form.value.costo)
  if (!precio || !costo || precio <= 0) return null
  return ((precio - costo) / precio * 100).toFixed(1)
})

// ── Carga inicial ─────────────────────────────────────────────
onMounted(async () => {
  loadingInit.value = true
  try {
    const { data } = await categoriaService.getAll()
    categorias.value = data

    if (esEdicion.value) {
      const { data: prod } = await productoService.getById(route.params.id)
      form.value = {
        nombre:         prod.nombre         ?? '',
        descripcion:    prod.descripcion    ?? '',
        precio:         prod.precio         ?? '',
        costo:          prod.costo          ?? '',
        categoriaId:    prod.categoria?.id  ?? prod.categoriaId ?? '',
        areaProduccion: prod.areaProduccion ?? '',
      }
    }
  } catch (e) {
    console.error('ProductoForm init:', e)
    toast.error('Error al cargar los datos.')
  } finally {
    loadingInit.value = false
  }
})

// ── Validación ────────────────────────────────────────────────
function validar() {
  const e = {}
  if (!form.value.nombre.trim()) e.nombre      = 'El nombre es requerido.'
  if (form.value.precio === '')  e.precio      = 'El precio es requerido.'
  if (Number(form.value.precio) <= 0) e.precio = 'El precio debe ser mayor a 0.'
  if (!form.value.categoriaId)   e.categoriaId = 'Selecciona una categoría.'
  errores.value = e
  return Object.keys(e).length === 0
}

// ── Guardar ───────────────────────────────────────────────────
async function guardar() {
  if (!validar()) return
  loadingGuardar.value = true
  try {
    const payload = {
      ...form.value,
      precio:         Number(form.value.precio) || null,
      costo:          form.value.costo !== '' ? Number(form.value.costo) : null,
      categoriaId:    Number(form.value.categoriaId),
      areaProduccion: form.value.areaProduccion || null,
    }

    if (esEdicion.value) {
      await productoStore.actualizarProducto(Number(route.params.id), payload)
    } else {
      await productoStore.crearProducto(payload)
    }

    router.push('/productos')
  } catch (e) {
    console.error('guardarProducto:', e)
    toast.error('Error al guardar el producto. Verifica los datos e intenta de nuevo.')
  } finally {
    loadingGuardar.value = false
  }
}

function cancelar() {
  router.push('/productos')
}

function margenClass(pct) {
  if (pct < 20) return 'margen-value--danger'
  if (pct < 40) return 'margen-value--warning'
  return 'margen-value--ok'
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ titulo }}</h1>
        <p class="page-subtitle">
          {{ esEdicion ? 'Modifica los datos del producto' : 'Agrega un nuevo producto al catálogo' }}
        </p>
      </div>
    </div>

    <div v-if="loadingInit" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando datos…</span>
    </div>

    <div v-else class="form-card card">
      <div class="card-body">
        <div class="form-grid">

          <!-- Nombre -->
          <div class="form-group form-col-full">
            <label class="form-label required">Nombre</label>
            <input
              v-model="form.nombre"
              type="text"
              class="form-input"
              :class="{ error: errores.nombre }"
              placeholder="Ej. Cappuccino, Tostada de aguacate…"
              autofocus
            />
            <span v-if="errores.nombre" class="form-error">{{ errores.nombre }}</span>
          </div>

          <!-- Descripción -->
          <div class="form-group form-col-full">
            <label class="form-label">Descripción</label>
            <textarea
              v-model="form.descripcion"
              class="form-textarea"
              rows="2"
              placeholder="Descripción breve (opcional)"
            />
          </div>

          <!-- Precio -->
          <div class="form-group">
            <label class="form-label required">Precio de venta</label>
            <div class="input-prefix-wrap">
              <span class="input-prefix">$</span>
              <input
                v-model="form.precio"
                type="number"
                min="0"
                step="0.01"
                class="form-input input-with-prefix"
                :class="{ error: errores.precio }"
                placeholder="0.00"
              />
            </div>
            <span v-if="errores.precio" class="form-error">{{ errores.precio }}</span>
          </div>

          <!-- Costo -->
          <div class="form-group">
            <label class="form-label">Costo de producción</label>
            <div class="input-prefix-wrap">
              <span class="input-prefix">$</span>
              <input
                v-model="form.costo"
                type="number"
                min="0"
                step="0.01"
                class="form-input input-with-prefix"
                placeholder="0.00"
              />
            </div>
            <span class="form-hint">Opcional. Se puede calcular desde la receta.</span>
          </div>

          <!-- Categoría -->
          <div class="form-group">
            <label class="form-label required">Categoría</label>
            <select
              v-model="form.categoriaId"
              class="form-select"
              :class="{ error: errores.categoriaId }"
            >
              <option value="" disabled>Seleccionar categoría…</option>
              <option v-for="cat in categorias" :key="cat.id" :value="cat.id">
                {{ cat.nombre }}
              </option>
            </select>
            <span v-if="errores.categoriaId" class="form-error">{{ errores.categoriaId }}</span>
          </div>

          <!-- Área de producción -->
          <div class="form-group">
            <label class="form-label">Área de producción</label>
            <div class="area-options">
              <label
                class="area-option"
                :class="{ 'area-option--active': form.areaProduccion === '' }"
              >
                <input v-model="form.areaProduccion" type="radio" value="" class="sr-only" />
                Sin área
              </label>
              <label
                v-for="a in AREAS_PRODUCCION"
                :key="a"
                class="area-option"
                :class="{ 'area-option--active': form.areaProduccion === a }"
              >
                <input v-model="form.areaProduccion" type="radio" :value="a" class="sr-only" />
                {{ a }}
              </label>
            </div>
            <span class="form-hint">Dónde se prepara este producto. Usado en la vista de comanda.</span>
          </div>

          <!-- Preview margen -->
          <div v-if="margenPreview !== null" class="form-group margen-preview">
            <label class="form-label">Margen estimado</label>
            <div class="margen-value" :class="margenClass(Number(margenPreview))">
              {{ margenPreview }}%
            </div>
          </div>

        </div>
      </div>

      <div class="card-footer">
        <button class="btn btn-ghost" @click="cancelar">Cancelar</button>
        <button
          class="btn btn-primary"
          :disabled="loadingGuardar"
          @click="guardar"
        >
          <span v-if="loadingGuardar" class="spinner" />
          <span v-else>{{ esEdicion ? 'Guardar cambios' : 'Crear producto' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-card {
  max-width: 720px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 1.5rem;
}

.form-col-full {
  grid-column: 1 / -1;
}

.input-prefix-wrap {
  position: relative;
}

.input-prefix {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  font-size: 0.875rem;
  pointer-events: none;
}

.input-with-prefix {
  padding-left: 1.75rem;
}

.margen-preview {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  justify-content: flex-start;
}

.margen-value {
  font-family: var(--font-heading);
  font-size: 1.5rem;
  padding: 0.375rem 0;
}

.margen-value--ok      { color: var(--color-primary); }
.margen-value--warning { color: var(--color-terracota); }
.margen-value--danger  { color: var(--color-danger); }

.area-options {
  display: flex;
  gap: 0.625rem;
}

.area-option {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  text-align: center;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
  color: var(--color-text-muted);
}

.area-option--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #fdfaf5;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1.25rem 1.5rem;
  border-top: 1px solid var(--color-border);
}
</style>