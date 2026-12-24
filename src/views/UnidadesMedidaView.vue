<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { unidadMedidaService } from '@/services/api'
import { useConfirm } from '@/composables/useConfirm'

const toast   = useToast()
const { confirm } = useConfirm()
const unidades = ref([])
const loading  = ref(false)

// Modal
const modalAbierto   = ref(false)
const editando       = ref(null)
const loadingGuardar = ref(false)
const form           = ref({ nombre: '', abreviatura: '' })
const errores        = ref({})

onMounted(cargar)

async function cargar() {
  loading.value = true
  try {
    const { data } = await unidadMedidaService.getAll()
    unidades.value = data
  } catch {
    toast.error('Error al cargar las unidades de medida.')
  } finally {
    loading.value = false
  }
}

function abrirCrear() {
  editando.value     = null
  form.value         = { nombre: '', abreviatura: '' }
  errores.value      = {}
  modalAbierto.value = true
}

function abrirEditar(unidad) {
  editando.value     = unidad
  form.value         = { nombre: unidad.nombre, abreviatura: unidad.abreviatura ?? '' }
  errores.value      = {}
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
}

function validar() {
  const e = {}
  if (!form.value.nombre.trim())       e.nombre       = 'El nombre es requerido.'
  if (!form.value.abreviatura.trim())  e.abreviatura  = 'La abreviatura es requerida.'
  errores.value = e
  return Object.keys(e).length === 0
}

async function guardar() {
  if (!validar()) return
  loadingGuardar.value = true
  try {
    const payload = {
      nombre:      form.value.nombre.trim(),
      abreviatura: form.value.abreviatura.trim(),
    }
    if (editando.value) {
      const { data } = await unidadMedidaService.update(editando.value.id, payload)
      const idx = unidades.value.findIndex(u => u.id === editando.value.id)
      if (idx !== -1) unidades.value[idx] = data
      toast.success('Unidad de medida actualizada.')
    } else {
      const { data } = await unidadMedidaService.create(payload)
      unidades.value.push(data)
      toast.success('Unidad de medida creada.')
    }
    cerrarModal()
  } catch {
    toast.error('Error al guardar la unidad de medida.')
  } finally {
    loadingGuardar.value = false
  }
}

async function eliminar(unidad) {
  const ok = await confirm({
    title:        'Eliminar unidad de medida',
    message:      `¿Eliminar "${unidad.nombre} (${unidad.abreviatura})"?`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await unidadMedidaService.delete(unidad.id)
    unidades.value = unidades.value.filter(u => u.id !== unidad.id)
    toast.success('Unidad de medida eliminada.')
  } catch {
    toast.error('Error al eliminar la unidad de medida.')
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Unidades de medida</h1>
        <p class="page-subtitle">Unidades usadas en insumos y recetas</p>
      </div>
      <button class="btn btn-primary" @click="abrirCrear">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nueva unidad
      </button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando unidades…</span>
    </div>

    <div v-else-if="unidades.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <line x1="19" y1="5" x2="5" y2="19"/>
        <circle cx="6.5" cy="6.5" r="2.5"/>
        <circle cx="17.5" cy="17.5" r="2.5"/>
      </svg>
      <p class="text-muted text-sm">No hay unidades de medida registradas.</p>
      <button class="btn btn-outline btn-sm" @click="abrirCrear">Crear la primera</button>
    </div>

    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Abreviatura</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="unidad in unidades" :key="unidad.id">
            <td class="font-medium">{{ unidad.nombre }}</td>
            <td>
              <span class="status-pill status-pill--pending">{{ unidad.abreviatura }}</span>
            </td>
            <td>
              <div class="actions">
                <button class="btn btn-ghost btn-sm btn-icon" title="Editar" @click="abrirEditar(unidad)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button class="btn btn-ghost btn-sm btn-icon" title="Eliminar" style="color:var(--color-danger)" @click="eliminar(unidad)">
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

    <!-- Modal crear/editar -->
    <Teleport to="body">
      <div v-if="modalAbierto" class="modal-backdrop" @click.self="cerrarModal">
        <div class="modal">
          <div class="modal-header">
            <h3>{{ editando ? 'Editar unidad' : 'Nueva unidad de medida' }}</h3>
            <button class="btn btn-ghost btn-icon" @click="cerrarModal">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label required">Nombre</label>
              <input
                v-model="form.nombre"
                type="text"
                class="form-input"
                :class="{ error: errores.nombre }"
                placeholder="Ej. Kilogramo, Litro, Pieza…"
                autofocus
              />
              <span v-if="errores.nombre" class="form-error">{{ errores.nombre }}</span>
            </div>
            <div class="form-group">
              <label class="form-label required">Abreviatura</label>
              <input
                v-model="form.abreviatura"
                type="text"
                class="form-input"
                :class="{ error: errores.abreviatura }"
                placeholder="Ej. kg, L, pza…"
              />
              <span v-if="errores.abreviatura" class="form-error">{{ errores.abreviatura }}</span>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
            <button class="btn btn-primary" :disabled="loadingGuardar" @click="guardar">
              <span v-if="loadingGuardar" class="spinner" />
              <span v-else>{{ editando ? 'Guardar cambios' : 'Crear unidad' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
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