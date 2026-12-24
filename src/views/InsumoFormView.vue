<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useInsumoStore } from '@/stores/insumoStore'
import { insumoService, categoriaService, unidadMedidaService } from '@/services/api'

const route  = useRoute()
const router = useRouter()
const toast  = useToast()
const insumoStore = useInsumoStore()

const esEdicion = computed(() => !!route.params.id)
const titulo    = computed(() => esEdicion.value ? 'Editar insumo' : 'Nuevo insumo')

const categorias    = ref([])
const unidades      = ref([])
const loadingInit   = ref(false)
const loadingGuardar = ref(false)
const errores       = ref({})

const TEMPERATURAS  = ['AMBIENTE', 'FRÍO', 'CALIENTE']
const AREAS_ALMACEN = ['COCINA', 'ALMACÉN', 'BARRA', 'DECORACIÓN', 'EVENTOS', 'VITRINA', 'LIMPIEZA', 'COMPOSTABLES']

const form = ref({
  nombre:         '',
  descripcion:    '',
  stockActual:    '',
  stockMinimo:    '',
  categoriaId:    '',
  unidadMedidaId: '',
  perecedero:     false,
  temperatura:    '',
  areaAlmacen:    '',
})

// ── Carga inicial ─────────────────────────────────────────────
onMounted(async () => {
  loadingInit.value = true
  try {
    const [cats, unds] = await Promise.all([
      categoriaService.getAll(),
      unidadMedidaService.getAll(),
    ])
    categorias.value = cats.data
    unidades.value   = unds.data

    if (esEdicion.value) {
      const { data } = await insumoService.getById(route.params.id)
      form.value = {
        nombre:         data.nombre         ?? '',
        descripcion:    data.descripcion    ?? '',
        stockActual:    data.stockActual    ?? '',
        stockMinimo:    data.stockMinimo    ?? '',
        categoriaId:    data.categoria?.id  ?? data.categoriaId    ?? '',
        unidadMedidaId: data.unidadMedida?.id ?? data.unidadMedidaId ?? '',
        perecedero:     data.perecedero     ?? false,
        temperatura:    data.temperatura    ?? '',
        areaAlmacen:    data.areaAlmacen    ?? '',
      }
    }
  } catch (e) {
    console.error('InsumoForm init:', e)
    toast.error('Error al cargar los datos.')
  } finally {
    loadingInit.value = false
  }
})

// ── Validación ────────────────────────────────────────────────
function validar() {
  const e = {}
  if (!form.value.nombre.trim())       e.nombre         = 'El nombre es requerido.'
  if (form.value.stockActual === '')   e.stockActual    = 'El stock actual es requerido.'
  if (form.value.stockMinimo === '')   e.stockMinimo    = 'El stock mínimo es requerido.'
  if (!form.value.categoriaId)         e.categoriaId    = 'Selecciona una categoría.'
  if (!form.value.unidadMedidaId)      e.unidadMedidaId = 'Selecciona una unidad de medida.'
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
      stockActual:    Number(form.value.stockActual),
      stockMinimo:    Number(form.value.stockMinimo),
      categoriaId:    Number(form.value.categoriaId),
      unidadMedidaId: Number(form.value.unidadMedidaId),
      temperatura:    form.value.temperatura  || null,
      areaAlmacen:    form.value.areaAlmacen  || null,
    }

    if (esEdicion.value) {
      await insumoStore.actualizarInsumo(Number(route.params.id), payload)
    } else {
      await insumoStore.crearInsumo(payload)
    }

    router.push('/insumos')
  } catch (e) {
    console.error('guardarInsumo:', e)
    toast.error('Error al guardar el insumo. Verifica los datos e intenta de nuevo.')
  } finally {
    loadingGuardar.value = false
  }
}

function cancelar() {
  router.push('/insumos')
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ titulo }}</h1>
        <p class="page-subtitle">
          {{ esEdicion ? 'Modifica los datos del insumo' : 'Registra un nuevo insumo en el inventario' }}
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
              placeholder="Ej. Café molido, Leche entera…"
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

          <!-- Stock actual -->
          <div class="form-group">
            <label class="form-label required">Stock actual</label>
            <input
              v-model="form.stockActual"
              type="number"
              min="0"
              step="any"
              class="form-input"
              :class="{ error: errores.stockActual }"
              placeholder="0"
            />
            <span v-if="errores.stockActual" class="form-error">{{ errores.stockActual }}</span>
          </div>

          <!-- Stock mínimo -->
          <div class="form-group">
            <label class="form-label required">Stock mínimo</label>
            <input
              v-model="form.stockMinimo"
              type="number"
              min="0"
              step="any"
              class="form-input"
              :class="{ error: errores.stockMinimo }"
              placeholder="0"
            />
            <span v-if="errores.stockMinimo" class="form-error">{{ errores.stockMinimo }}</span>
            <span class="form-hint">Se generará una alerta cuando el stock baje de este valor.</span>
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

          <!-- Unidad de medida -->
          <div class="form-group">
            <label class="form-label required">Unidad de medida</label>
            <select
              v-model="form.unidadMedidaId"
              class="form-select"
              :class="{ error: errores.unidadMedidaId }"
            >
              <option value="" disabled>Seleccionar unidad…</option>
              <option v-for="und in unidades" :key="und.id" :value="und.id">
                {{ und.nombre }} <template v-if="und.abreviatura">({{ und.abreviatura }})</template>
              </option>
            </select>
            <span v-if="errores.unidadMedidaId" class="form-error">{{ errores.unidadMedidaId }}</span>
          </div>
        </div>
      </div>

      <!-- Sección Almacenamiento -->
      <div class="card-body storage-section">
        <h4 class="section-title">Almacenamiento</h4>
        <div class="form-grid">

          <!-- Perecedero -->
          <div class="form-group form-col-full">
            <label class="toggle-label">
              <span class="toggle-wrap">
                <input v-model="form.perecedero" type="checkbox" class="toggle-input" />
                <span class="toggle-track">
                  <span class="toggle-thumb" />
                </span>
              </span>
              <span>
                Perecedero
                <span class="form-hint" style="display:block;margin-top:2px">
                  Requiere control de caducidad
                </span>
              </span>
            </label>
          </div>

          <!-- Temperatura -->
          <div class="form-group">
            <label class="form-label">Temperatura de almacenamiento</label>
            <select v-model="form.temperatura" class="form-select">
              <option value="">— Sin especificar —</option>
              <option v-for="t in TEMPERATURAS" :key="t" :value="t">{{ t }}</option>
            </select>
          </div>

          <!-- Área de almacén -->
          <div class="form-group">
            <label class="form-label">Área de almacén</label>
            <select v-model="form.areaAlmacen" class="form-select">
              <option value="">— Sin especificar —</option>
              <option v-for="a in AREAS_ALMACEN" :key="a" :value="a">{{ a }}</option>
            </select>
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
          <span v-else>{{ esEdicion ? 'Guardar cambios' : 'Crear insumo' }}</span>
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

.card-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1.25rem 1.5rem;
  border-top: 1px solid var(--color-border);
}

.storage-section {
  border-top: 1px solid var(--color-border);
}

.section-title {
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  margin: 0 0 1rem;
}

/* Toggle */
.toggle-label {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  cursor: pointer;
  user-select: none;
}

.toggle-wrap {
  position: relative;
  flex-shrink: 0;
  margin-top: 2px;
}

.toggle-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-track {
  display: block;
  width: 40px;
  height: 22px;
  border-radius: 999px;
  background: var(--color-border);
  transition: background 0.2s;
  position: relative;
}

.toggle-input:checked + .toggle-track {
  background: var(--color-primary);
}

.toggle-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

.toggle-input:checked + .toggle-track .toggle-thumb {
  transform: translateX(18px);
}
</style>