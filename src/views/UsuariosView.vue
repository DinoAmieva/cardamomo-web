<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import { usuarioService } from '@/services/api'
import { useConfirm } from '@/composables/useConfirm'

const toast = useToast()
const { confirm } = useConfirm()

const ROLES = ['ADMIN', 'EMPLEADO']

// ── Lista ─────────────────────────────────────────────────────
const usuarios = ref([])
const loading  = ref(false)

async function cargarUsuarios() {
  loading.value = true
  try {
    const { data } = await usuarioService.getAll()
    usuarios.value = data ?? []
  } catch {
    usuarios.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => cargarUsuarios())

// ── Desactivar / activar ──────────────────────────────────────
async function toggleActivo(usuario) {
  const nuevoEstado = !usuario.activo
  try {
    await usuarioService.update(usuario.id, { ...usuario, activo: nuevoEstado })
    usuario.activo = nuevoEstado
    toast.success(nuevoEstado ? 'Usuario activado.' : 'Usuario desactivado.')
  } catch {
    toast.error('Error al cambiar el estado del usuario.')
  }
}

// ── Eliminar ──────────────────────────────────────────────────
async function eliminar(usuario) {
  const ok = await confirm({
    title:        'Eliminar usuario',
    message:      `¿Eliminar al usuario "${usuario.username}"? Esta acción no se puede deshacer.`,
    confirmLabel: 'Eliminar',
    variant:      'danger',
  })
  if (!ok) return
  try {
    await usuarioService.remove(usuario.id)
    usuarios.value = usuarios.value.filter(u => u.id !== usuario.id)
    toast.success('Usuario eliminado.')
  } catch {
    toast.error('Error al eliminar el usuario.')
  }
}

// ── Modal crear / editar ──────────────────────────────────────
const modalAbierto   = ref(false)
const editando       = ref(null)
const loadingGuardar = ref(false)

const FORM_VACIO = () => ({
  username: '',
  password: '',
  rol:      'EMPLEADO',
})

const form = ref(FORM_VACIO())

function abrirCrear() {
  editando.value     = null
  form.value         = FORM_VACIO()
  modalAbierto.value = true
}

function abrirEditar(usuario) {
  editando.value = usuario
  form.value = {
    username: usuario.username ?? '',
    password: '',
    rol:      usuario.rol      ?? 'EMPLEADO',
  }
  modalAbierto.value = true
}

function cerrarModal() {
  modalAbierto.value = false
  editando.value     = null
  form.value         = FORM_VACIO()
}

async function guardar() {
  if (!form.value.username.trim()) {
    toast.error('El nombre de usuario es requerido.')
    return
  }
  if (!editando.value && !form.value.password.trim()) {
    toast.error('La contraseña es requerida al crear un usuario.')
    return
  }

  loadingGuardar.value = true
  try {
    if (editando.value) {
      const payload = { rol: form.value.rol }
      if (form.value.password.trim()) payload.password = form.value.password
      const { data } = await usuarioService.update(editando.value.id, payload)
      const idx = usuarios.value.findIndex(u => u.id === editando.value.id)
      if (idx !== -1) usuarios.value[idx] = data ?? { ...editando.value, ...payload }
      toast.success('Usuario actualizado.')
    } else {
      const { data } = await usuarioService.create({
        username: form.value.username.trim(),
        password: form.value.password,
        rol:      form.value.rol,
      })
      usuarios.value.unshift(data)
      toast.success('Usuario creado.')
    }
    cerrarModal()
  } catch {
    toast.error('Error al guardar el usuario.')
  } finally {
    loadingGuardar.value = false
  }
}

// ── Helpers ───────────────────────────────────────────────────
function rolClass(rol) {
  return rol === 'ADMIN' ? 'status-pill--ok' : 'status-pill--pending'
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Usuarios</h1>
        <p class="page-subtitle">Gestión de accesos al sistema</p>
      </div>
      <button class="btn btn-primary" @click="abrirCrear">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nuevo usuario
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="loading-state">
      <span class="spinner spinner--lg" />
      <span>Cargando usuarios…</span>
    </div>

    <!-- Vacío -->
    <div v-else-if="usuarios.length === 0" class="empty-state card card-body">
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--color-border)">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      <p class="text-muted text-sm">No hay usuarios registrados.</p>
      <button class="btn btn-outline btn-sm" @click="abrirCrear">Crear el primero</button>
    </div>

    <!-- Tabla -->
    <div v-else class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>#</th>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Estado</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in usuarios" :key="u.id" :class="{ 'row--inactive': u.activo === false }">
            <td class="text-muted text-sm">{{ u.id }}</td>
            <td>
              <span class="font-medium">{{ u.username }}</span>
              <span v-if="u.nombre" class="text-xs text-muted" style="display:block">{{ u.nombre }}</span>
            </td>
            <td>
              <span class="status-pill" :class="rolClass(u.rol)">{{ u.rol ?? '—' }}</span>
            </td>
            <td>
              <span
                class="status-pill"
                :class="u.activo === false ? 'status-pill--danger' : 'status-pill--ok'"
              >
                {{ u.activo === false ? 'Inactivo' : 'Activo' }}
              </span>
            </td>
            <td>
              <div class="actions">
                <!-- Editar -->
                <button
                  class="btn btn-ghost btn-sm btn-icon"
                  title="Editar"
                  @click="abrirEditar(u)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>

                <!-- Activar / Desactivar -->
                <button
                  class="btn btn-ghost btn-sm btn-icon"
                  :title="u.activo === false ? 'Activar usuario' : 'Desactivar usuario'"
                  :style="u.activo === false ? 'color:var(--color-primary)' : 'color:var(--color-text-muted)'"
                  @click="toggleActivo(u)"
                >
                  <svg v-if="u.activo === false" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 8h1a4 4 0 0 1 0 8h-1"/>
                    <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
                    <line x1="6" y1="1" x2="6" y2="4"/>
                    <line x1="10" y1="1" x2="10" y2="4"/>
                    <line x1="14" y1="1" x2="14" y2="4"/>
                  </svg>
                  <svg v-else xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="1" y="5" width="22" height="14" rx="7" ry="7"/>
                    <circle cx="8" cy="12" r="3"/>
                  </svg>
                </button>

                <!-- Eliminar -->
                <button
                  class="btn btn-ghost btn-sm btn-icon"
                  title="Eliminar usuario"
                  style="color:var(--color-danger)"
                  @click="eliminar(u)"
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

    <!-- ── Modal crear / editar ──────────────────────────────── -->
    <div v-if="modalAbierto" class="usr-overlay" @click.self="cerrarModal">
      <div class="usr-modal">
        <div class="usr-header">
          <h2 class="usr-title">{{ editando ? 'Editar usuario' : 'Nuevo usuario' }}</h2>
          <button class="btn btn-ghost btn-icon" @click="cerrarModal">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="usr-body">
          <!-- Username — solo editable en creación -->
          <div class="form-group">
            <label class="form-label">
              Nombre de usuario <span style="color:var(--color-danger)">*</span>
            </label>
            <input
              v-model="form.username"
              type="text"
              class="form-input"
              :disabled="!!editando"
              placeholder="Ej. jgarcia"
              autocomplete="off"
            />
            <span v-if="editando" class="form-hint">El nombre de usuario no puede cambiarse.</span>
          </div>

          <!-- Contraseña -->
          <div class="form-group">
            <label class="form-label">
              Contraseña
              <span v-if="!editando" style="color:var(--color-danger)">*</span>
              <span v-else class="form-hint" style="display:inline;margin-left:0.25rem">(dejar vacío para no cambiar)</span>
            </label>
            <input
              v-model="form.password"
              type="password"
              class="form-input"
              placeholder="••••••••"
              autocomplete="new-password"
            />
          </div>

          <!-- Rol -->
          <div class="form-group">
            <label class="form-label">Rol <span style="color:var(--color-danger)">*</span></label>
            <div class="rol-options">
              <label
                v-for="r in ROLES"
                :key="r"
                class="rol-option"
                :class="{ 'rol-option--active': form.rol === r }"
              >
                <input v-model="form.rol" type="radio" :value="r" class="sr-only" />
                {{ r }}
              </label>
            </div>
          </div>
        </div>

        <div class="usr-footer">
          <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
          <button class="btn btn-primary" :disabled="loadingGuardar" @click="guardar">
            <span v-if="loadingGuardar" class="spinner" />
            <span v-else>{{ editando ? 'Guardar cambios' : 'Crear usuario' }}</span>
          </button>
        </div>
      </div>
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

.row--inactive td {
  opacity: 0.55;
}

/* Modal */
.usr-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.usr-modal {
  background: var(--color-surface, #fff);
  border-radius: var(--radius-lg, 12px);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  width: min(480px, 95vw);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.usr-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
}

.usr-title {
  font-family: var(--font-heading);
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0;
}

.usr-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.usr-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--color-border);
}

/* Selector de rol */
.rol-options {
  display: flex;
  gap: 0.75rem;
}

.rol-option {
  flex: 1;
  padding: 0.625rem 1rem;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  text-align: center;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
  color: var(--color-text-muted);
}

.rol-option--active {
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

/* Input deshabilitado */
.form-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: var(--color-surface-hover, #f5f5f5);
}
</style>