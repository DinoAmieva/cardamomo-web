import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
    },
    {
      path: '/insumos',
      name: 'insumos',
      component: () => import('@/views/InsumosView.vue'),
    },
    {
      path: '/insumos/nuevo',
      name: 'insumos-nuevo',
      component: () => import('@/views/InsumoFormView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/insumos/:id/editar',
      name: 'insumos-editar',
      component: () => import('@/views/InsumoFormView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/productos',
      name: 'productos',
      component: () => import('@/views/ProductosView.vue'),
    },
    {
      path: '/productos/nuevo',
      name: 'productos-nuevo',
      component: () => import('@/views/ProductoFormView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/productos/:id/editar',
      name: 'productos-editar',
      component: () => import('@/views/ProductoFormView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/productos/:id/receta',
      name: 'productos-receta',
      component: () => import('@/views/RecetaView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/ordenes',
      name: 'ordenes',
      component: () => import('@/views/OrdenesView.vue'),
    },
    {
      path: '/ordenes/nueva',
      name: 'ordenes-nueva',
      component: () => import('@/views/NuevaOrdenView.vue'),
    },
    {
      path: '/reportes',
      name: 'reportes',
      component: () => import('@/views/ReportesView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/categorias',
      name: 'categorias',
      component: () => import('@/views/CategoriasView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/unidades-medida',
      name: 'unidades-medida',
      component: () => import('@/views/UnidadesMedidaView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/insumos/:id/movimientos',
      name: 'insumos-movimientos',
      component: () => import('@/views/MovimientosView.vue'),
    },
    {
      path: '/reservaciones',
      name: 'reservaciones',
      component: () => import('@/views/ReservacionesView.vue'),
    },
    {
      path: '/usuarios',
      name: 'usuarios',
      component: () => import('@/views/UsuariosView.vue'),
      meta: { adminOnly: true },
    },
    {
      path: '/comanda',
      name: 'comanda',
      component: () => import('@/views/ComandaView.vue'),
    },
    {
      path: '/proveedores',
      name: 'proveedores',
      component: () => import('@/views/ProveedoresView.vue'),
      meta: { adminOnly: true },
    },
  ],
})

// ── Navigation guard ──────────────────────────────────────────
router.beforeEach(to => {
  const token = sessionStorage.getItem('token')

  if (!to.meta.public && !token) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'login' && token) {
    return { name: 'dashboard' }
  }
  if (to.meta.adminOnly && token) {
    const user = JSON.parse(sessionStorage.getItem('user') ?? 'null')
    const isAdmin = user?.rol === 'ADMIN' || user?.role === 'ADMIN'
    if (!isAdmin) return { name: 'dashboard' }
  }
})

export default router