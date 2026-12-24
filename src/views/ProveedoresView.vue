<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { proveedorService } from '@/services/api'
import { useConfirm } from '@/composables/useConfirm'

const toast       = useToast()
const { confirm } = useConfirm()

const proveedores    = ref([])
const loading        = ref(false)
const modalAbierto   = ref(false)
const editando       = ref(null)
const loadingGuardar = ref(false)
const errores        = ref({})

const FORM_VACIO = () => ({ nombre: '', contacto: '', telefono: '', email: '' })
const form       = ref(FORM_VACIO())

onMounted(cargar)

async function cargar() {
  loading.value = true
  try {
    const { data } = await proveedorService.getAll()
    proveedores.value = Array.isArray(data) ? data : (data?.content ?? [])
  } catch {
    toast.error('Error al cargar los proveedores.')
  } finally {
    loading.value = false
  }
}

function abrirCrear() {
  editando.value     = null
  form.value         = FORM_VACIO()
  errores.value      = {}
  modalAbierto.value = true
}

function abrirEditar(p) {
  editando.value = p
  form.value     = {
    nombre:   p.nombre   ?? '',
    contacto: p.contacto ?? '',
    telefono: p.telefono ?? '',
    email:    p.email    ?? '',
  }
  errores.value      = {}
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
  editando.value     = null
  form.value         = FORM_VACIO()
}

function validar() {
  const e = {}
  if (!form.value.nombre.trim()) e.nombre = 'El nombre es requerido.'
  if (form.value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email))
    e.email = 'Formato de email inválido.'
  errores.value = e
  return Object.keys(e).length === 0
}

async function guardar() {
  if (!validar()) return
  loadingGuardar.value = true
  try {
    const payload = {
      nombre:   form.value.nombre.trim(),
      contacto: form.value.contacto.trim() || null,
      telefono: form.value.telefono.trim() || null,
      email:    form.value.email.trim()    || null,
    }
    if (editando.value) {
      const { data } = await proveedorService.update(editando.value.id, payload)
      const idx = proveedores.value.findIndex(p => p.id === editando.value.id)
      if (idx !== -1) proveedores.value[idx] = data ?? { ...editando.value, ...payload }
      toast.success('Proveedor actualizado.')
    } else {
      const { data } = await proveedorService.create(payload)
      proveedores.value.push(data)
      toast.success('Proveedor creado.')
    }
    cerrarModal()
  } catch {
    toast.error('Error al guardar el proveedor.')
  } finally {
    loadingGuardar.value = false
  }
}

async function eliminar(p) {
  const ok = await confirm({
    title:        'Eliminar proveedor',
    message:      `¿Eliminar al proveedor "${p.nombre}"? Esta acción no se puede deshacer.`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await proveedorService.delete(p.id)
    proveedores.value = proveedores.value.filter(x => x.id !== p.id)
    toast.success('Proveedor eliminado.')
  } catch {
    toast.error('Error al eliminar el proveedor.')
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Proveedores</h1>
        <p class="page-subtitle">Gestión de proveedores de insumos</p>
      </div>
      <button class="btn btn-primary" @click="abrirCrear">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nuevo proveedor
      </button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando proveedores…</span>
    </div>

    <div v-else-if="proveedores.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      <p class="text-muted text-sm">No hay proveedores registrados.</p>
      <button class="btn btn-outline btn-sm" @click="abrirCrear">Crear el primero</button>
    </div>

    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Contacto</th>
            <th>Teléfono</th>
            <th>Email</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in proveedores" :key="p.id">
            <td class="font-medium">{{ p.nombre }}</td>
            <td class="text-sm text-muted">{{ p.contacto ?? '—' }}</td>
            <td class="text-sm text-muted">{{ p.telefono ?? '—' }}</td>
            <td class="text-sm text-muted">{{ p.email ?? '—' }}</td>
            <td>
              <div class="actions">
                <button class="btn btn-ghost btn-sm btn-icon" title="Editar" @click="abrirEditar(p)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button
                  class="btn btn-ghost btn-sm btn-icon"
                  title="Eliminar"
                  style="color:var(--color-danger)"
                  @click="eliminar(p)"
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

    <!-- Modal crear / editar -->
    <Teleport to="body">
      <div v-if="modalAbierto" class="modal-backdrop" @click.self="cerrarModal">
        <div class="modal">
          <div class="modal-header">
            <h3>{{ editando ? 'Editar proveedor' : 'Nuevo proveedor' }}</h3>
            <button class="btn btn-ghost btn-icon" @click="cerrarModal">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <div class="prov-grid">
              <div class="form-group prov-col-full">
                <label class="form-label required">Nombre</label>
                <input
                  v-model="form.nombre"
                  type="text"
                  class="form-input"
                  :class="{ error: errores.nombre }"
                  placeholder="Ej. Distribuidora La Merced"
                  autofocus
                />
                <span v-if="errores.nombre" class="form-error">{{ errores.nombre }}</span>
              </div>

              <div class="form-group">
                <label class="form-label">Persona de contacto</label>
                <input
                  v-model="form.contacto"
                  type="text"
                  class="form-input"
                  placeholder="Ej. Juan García"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Teléfono</label>
                <input
                  v-model="form.telefono"
                  type="tel"
                  class="form-input"
                  placeholder="Ej. 55 1234 5678"
                />
              </div>

              <div class="form-group prov-col-full">
                <label class="form-label">Email</label>
                <input
                  v-model="form.email"
                  type="email"
                  class="form-input"
                  :class="{ error: errores.email }"
                  placeholder="Ej. ventas@proveedor.com"
                />
                <span v-if="errores.email" class="form-error">{{ errores.email }}</span>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
            <button class="btn btn-primary" :disabled="loadingGuardar" @click="guardar">
              <span v-if="loadingGuardar" class="spinner" />
              <span v-else>{{ editando ? 'Guardar cambios' : 'Crear proveedor' }}</span>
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

.prov-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 1.25rem;
}

.prov-col-full {
  grid-column: 1 / -1;
}
</style>