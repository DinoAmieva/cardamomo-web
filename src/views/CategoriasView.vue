<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { categoriaService } from '@/services/api'
import { useConfirm } from '@/composables/useConfirm'

const toast      = useToast()
const { confirm } = useConfirm()
const categorias = ref([])
const loading    = ref(false)

// Modal
const modalAbierto  = ref(false)
const editando      = ref(null)   // null = crear, objeto = editar
const loadingGuardar = ref(false)
const form          = ref({ nombre: '', descripcion: '' })
const errorNombre   = ref('')

onMounted(cargar)

async function cargar() {
  loading.value = true
  try {
    const { data } = await categoriaService.getAll()
    categorias.value = data
  } catch {
    toast.error('Error al cargar las categorías.')
  } finally {
    loading.value = false
  }
}

function abrirCrear() {
  editando.value    = null
  form.value        = { nombre: '', descripcion: '' }
  errorNombre.value = ''
  modalAbierto.value = true
}

function abrirEditar(cat) {
  editando.value    = cat
  form.value        = { nombre: cat.nombre, descripcion: cat.descripcion ?? '' }
  errorNombre.value = ''
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
}

async function guardar() {
  errorNombre.value = ''
  if (!form.value.nombre.trim()) {
    errorNombre.value = 'El nombre es requerido.'
    return
  }
  loadingGuardar.value = true
  try {
    const payload = {
      nombre:      form.value.nombre.trim(),
      descripcion: form.value.descripcion.trim() || null,
    }
    if (editando.value) {
      const { data } = await categoriaService.update(editando.value.id, payload)
      const idx = categorias.value.findIndex(c => c.id === editando.value.id)
      if (idx !== -1) categorias.value[idx] = data
      toast.success('Categoría actualizada.')
    } else {
      const { data } = await categoriaService.create(payload)
      categorias.value.push(data)
      toast.success('Categoría creada.')
    }
    cerrarModal()
  } catch {
    toast.error('Error al guardar la categoría.')
  } finally {
    loadingGuardar.value = false
  }
}

async function eliminar(cat) {
  const ok = await confirm({
    title:        'Eliminar categoría',
    message:      `¿Eliminar la categoría "${cat.nombre}"?`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await categoriaService.delete(cat.id)
    categorias.value = categorias.value.filter(c => c.id !== cat.id)
    toast.success('Categoría eliminada.')
  } catch {
    toast.error('Error al eliminar la categoría.')
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Categorías</h1>
        <p class="page-subtitle">Clasificación de insumos y productos</p>
      </div>
      <button class="btn btn-primary" @click="abrirCrear">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nueva categoría
      </button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando categorías…</span>
    </div>

    <div v-else-if="categorias.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
        <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
      </svg>
      <p class="text-muted text-sm">No hay categorías registradas.</p>
      <button class="btn btn-outline btn-sm" @click="abrirCrear">Crear la primera</button>
    </div>

    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Descripción</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cat in categorias" :key="cat.id">
            <td class="font-medium">{{ cat.nombre }}</td>
            <td class="text-sm text-muted">{{ cat.descripcion ?? '—' }}</td>
            <td>
              <div class="actions">
                <button class="btn btn-ghost btn-sm btn-icon" title="Editar" @click="abrirEditar(cat)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button class="btn btn-ghost btn-sm btn-icon" title="Eliminar" style="color:var(--color-danger)" @click="eliminar(cat)">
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
            <h3>{{ editando ? 'Editar categoría' : 'Nueva categoría' }}</h3>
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
                :class="{ error: errorNombre }"
                placeholder="Ej. Lácteos, Granos, Bebidas…"
                autofocus
              />
              <span v-if="errorNombre" class="form-error">{{ errorNombre }}</span>
            </div>
            <div class="form-group">
              <label class="form-label">Descripción</label>
              <input
                v-model="form.descripcion"
                type="text"
                class="form-input"
                placeholder="Descripción breve (opcional)"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
            <button class="btn btn-primary" :disabled="loadingGuardar" @click="guardar">
              <span v-if="loadingGuardar" class="spinner" />
              <span v-else>{{ editando ? 'Guardar cambios' : 'Crear categoría' }}</span>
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