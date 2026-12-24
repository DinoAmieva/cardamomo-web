<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useInsumoStore } from '@/stores/insumoStore'
import { useAuthStore } from '@/stores/authStore'

const route      = useRoute()
const router     = useRouter()
const insumoStore = useInsumoStore()
const authStore  = useAuthStore()

const alertasCount = computed(() => insumoStore.alertas.length)

function isActive(path) {
  return route.path === path || route.path.startsWith(path + '/')
}

function cerrarSesion() {
  authStore.logout(router)
}
</script>

<template>
  <aside class="sidebar">
    <!-- Logo -->
    <div class="sidebar__brand">
      <img
        src="@/assets/logo.jpg"
        alt="Cardamomo Garden"
        class="sidebar__logo"
        onerror="this.style.display='none'"
      />
      <div class="sidebar__brand-text">
        <span class="sidebar__name">Cardamomo</span>
        <span class="sidebar__sub">Garden · Inventario</span>
      </div>
    </div>

    <!-- Nav -->
    <nav class="sidebar__nav">

      <!-- Resumen (sin grupo) -->
      <RouterLink
        to="/dashboard"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/dashboard') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
          </svg>
        </span>
        <span class="sidebar__label">Resumen</span>
      </RouterLink>

      <!-- INVENTARIO -->
      <div class="sidebar__group-label">Inventario</div>

      <RouterLink
        to="/insumos"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/insumos') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </span>
        <span class="sidebar__label">Insumos</span>
        <span v-if="alertasCount > 0" class="sidebar__badge">{{ alertasCount }}</span>
      </RouterLink>

      <RouterLink
        to="/productos"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/productos') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
            <line x1="3" y1="6" x2="21" y2="6"/>
            <path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
        </span>
        <span class="sidebar__label">Productos</span>
      </RouterLink>

      <RouterLink
        v-if="authStore.isAdmin"
        to="/categorias"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/categorias') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
          </svg>
        </span>
        <span class="sidebar__label">Categorías</span>
      </RouterLink>

      <RouterLink
        v-if="authStore.isAdmin"
        to="/unidades-medida"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/unidades-medida') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="5" x2="5" y2="19"/>
            <circle cx="6.5" cy="6.5" r="2.5"/>
            <circle cx="17.5" cy="17.5" r="2.5"/>
          </svg>
        </span>
        <span class="sidebar__label">Unidades de medida</span>
      </RouterLink>

      <!-- OPERACIÓN -->
      <div class="sidebar__group-label">Operación</div>

      <RouterLink
        to="/ordenes/nueva"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': route.path === '/ordenes/nueva' }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
        </span>
        <span class="sidebar__label">Nueva orden</span>
      </RouterLink>

      <RouterLink
        to="/ordenes"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': route.path === '/ordenes' }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        </span>
        <span class="sidebar__label">Órdenes</span>
      </RouterLink>

      <RouterLink
        to="/reservaciones"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/reservaciones') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
        </span>
        <span class="sidebar__label">Reservaciones</span>
      </RouterLink>

      <RouterLink
        to="/comanda"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/comanda') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
            <rect x="9" y="3" width="6" height="4" rx="1"/>
            <line x1="9" y1="12" x2="15" y2="12"/>
            <line x1="9" y1="16" x2="11" y2="16"/>
          </svg>
        </span>
        <span class="sidebar__label">Comanda</span>
      </RouterLink>

      <!-- ADMINISTRACIÓN -->
      <div v-if="authStore.isAdmin" class="sidebar__group-label">Administración</div>

      <RouterLink
        v-if="authStore.isAdmin"
        to="/proveedores"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/proveedores') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
            <rect x="1" y="10" width="22" height="10" rx="1" ry="1"/>
          </svg>
        </span>
        <span class="sidebar__label">Proveedores</span>
      </RouterLink>

      <RouterLink
        v-if="authStore.isAdmin"
        to="/usuarios"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/usuarios') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        </span>
        <span class="sidebar__label">Usuarios</span>
      </RouterLink>

      <!-- ANÁLISIS -->
      <div class="sidebar__group-label">Análisis</div>

      <RouterLink
        v-if="authStore.isAdmin"
        to="/reportes"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': isActive('/reportes') }"
      >
        <span class="sidebar__icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"/>
            <line x1="12" y1="20" x2="12" y2="4"/>
            <line x1="6"  y1="20" x2="6"  y2="14"/>
          </svg>
        </span>
        <span class="sidebar__label">Reportes</span>
      </RouterLink>

    </nav>

    <!-- Usuario + logout -->
    <div class="sidebar__user">
      <div class="sidebar__user-info">
        <span class="sidebar__user-name">{{ authStore.user?.username ?? 'Usuario' }}</span>
        <span class="sidebar__user-rol">{{ authStore.user?.rol ?? 'USER' }}</span>
      </div>
      <button class="btn btn-ghost btn-icon sidebar__logout" title="Cerrar sesión" @click="cerrarSesion">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  min-height: 100vh;
  background-color: var(--color-primary);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

/* Brand */
.sidebar__brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 1.25rem 1rem;
  border-bottom: 1px solid rgba(253, 250, 245, 0.12);
}

.sidebar__logo {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
}

.sidebar__brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.sidebar__name {
  font-family: var(--font-heading);
  font-size: 0.9375rem;
  color: #FDFAF5;
}

.sidebar__sub {
  font-size: 0.6875rem;
  color: rgba(253, 250, 245, 0.6);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

/* Nav */
.sidebar__nav {
  flex: 1;
  padding: 0.75rem 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* Etiquetas de grupo */
.sidebar__group-label {
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: rgba(253, 250, 245, 0.38);
  padding: 0.75rem 0.75rem 0.25rem;
  margin-top: 0.25rem;
}

.sidebar__item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5625rem 0.75rem;
  border-radius: var(--radius-md);
  color: rgba(253, 250, 245, 0.72);
  font-size: 0.875rem;
  transition: background var(--transition), color var(--transition);
  position: relative;
  cursor: pointer;
}

.sidebar__item:hover {
  background-color: rgba(253, 250, 245, 0.10);
  color: #FDFAF5;
}

.sidebar__item--active {
  background-color: rgba(253, 250, 245, 0.16);
  color: #FDFAF5;
  font-weight: 500;
}

.sidebar__icon {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.sidebar__label {
  flex: 1;
}

.sidebar__badge {
  background-color: var(--color-terracota);
  color: #fff;
  font-size: 0.6875rem;
  font-weight: 700;
  min-width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  line-height: 1;
}

/* Usuario */
.sidebar__user {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.875rem 0.75rem;
  border-top: 1px solid rgba(253, 250, 245, 0.12);
}

.sidebar__user-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sidebar__user-name {
  font-size: 0.8125rem;
  color: #FDFAF5;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar__user-rol {
  font-size: 0.625rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(253, 250, 245, 0.45);
  margin-top: 1px;
}

.sidebar__logout {
  color: rgba(253, 250, 245, 0.5);
  flex-shrink: 0;
}

.sidebar__logout:hover {
  color: #FDFAF5;
  background-color: rgba(253, 250, 245, 0.10);
}
</style>