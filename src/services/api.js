import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// ── Interceptor request: adjunta token ───────────────────────
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Interceptor response: manejo global de errores ───────────
api.interceptors.response.use(
  res => res,
  async err => {
    const { useToast } = await import('vue-toastification')
    const toast = useToast()

    if (!err.response) {
      // Sin respuesta del servidor (red caída, backend apagado, CORS)
      toast.error('No se puede conectar con el servidor. Verifica que el sistema esté activo.')
      return Promise.reject(err)
    }

    const status = err.response.status

    if (status === 401) {
      const { useAuthStore } = await import('@/stores/authStore')
      const { useRouter }    = await import('vue-router')
      const authStore = useAuthStore()
      authStore.logout()                                   // limpia estado, sin redirect
      useRouter().push('/login?expired=true')
      return Promise.reject(err)
    }

    if (status === 403) {
      toast.error('No tienes permiso para realizar esta acción.')
    } else if (status === 404) {
      toast.error('El recurso solicitado no existe.')
    } else if (status === 500) {
      toast.error('Error interno del servidor. Intenta de nuevo.')
    } else {
      toast.error('Ocurrió un error inesperado.')
    }

    return Promise.reject(err)
  }
)

// ── Categorías ────────────────────────────────────────────────
export const categoriaService = {
  getAll:  ()           => api.get('/categorias'),
  create:  (data)       => api.post('/categorias', data),
  update:  (id, data)   => api.put(`/categorias/${id}`, data),
  delete:  (id)         => api.delete(`/categorias/${id}`),
}

// ── Unidades de medida ────────────────────────────────────────
export const unidadMedidaService = {
  getAll:  ()           => api.get('/unidades-medida'),
  create:  (data)       => api.post('/unidades-medida', data),
  update:  (id, data)   => api.put(`/unidades-medida/${id}`, data),
  delete:  (id)         => api.delete(`/unidades-medida/${id}`),
}

// ── Insumos ───────────────────────────────────────────────────
export const insumoService = {
  getAll:     ()         => api.get('/insumos'),
  getById:    (id)       => api.get(`/insumos/${id}`),
  create:     (data)     => api.post('/insumos', data),
  update:     (id, data) => api.put(`/insumos/${id}`, data),
  delete:     (id)       => api.delete(`/insumos/${id}`),
  getAlertas: ()         => api.get('/insumos/alertas'),
}

// ── Stock ─────────────────────────────────────────────────────
export const stockService = {
  registrarEntrada: (insumoId, data)   => api.post(`/insumos/${insumoId}/entradas`, data),
  getMovimientos:   (insumoId, params) => api.get(`/insumos/${insumoId}/movimientos`, { params }),
}

// ── Proveedores ───────────────────────────────────────────────
export const proveedorService = {
  getAll:     ()           => api.get('/proveedores'),
  getActivos: ()           => api.get('/proveedores/activos'),
  create:     (data)       => api.post('/proveedores', data),
  update:     (id, data)   => api.put(`/proveedores/${id}`, data),
  delete:     (id)         => api.delete(`/proveedores/${id}`),
}

// ── Productos ─────────────────────────────────────────────────
export const productoService = {
  getAll:       ()           => api.get('/productos'),
  getById:      (id)         => api.get(`/productos/${id}`),
  create:       (data)       => api.post('/productos', data),
  update:       (id, data)   => api.put(`/productos/${id}`, data),
  delete:       (id)         => api.delete(`/productos/${id}`),
  getReceta:    (id)         => api.get(`/productos/${id}/receta`),
  updateReceta: (id, data)   => api.put(`/productos/${id}/receta`, data),
}

// ── Órdenes ───────────────────────────────────────────────────
export const ordenService = {
  getAll:       (params)       => api.get('/ordenes', { params }),
  getById:      (id)           => api.get(`/ordenes/${id}`),
  create:       (data)         => api.post('/ordenes', data),
  updateEstado: (id, estado)   => api.patch(`/ordenes/${id}/estado`, { estado }),
  updateItems:  (id, items)    => api.patch(`/ordenes/${id}/items`, { items }),
}

// ── Usuarios ──────────────────────────────────────────────────
export const usuarioService = {
  getAll:   ()           => api.get('/usuarios'),
  getById:  (id)         => api.get(`/usuarios/${id}`),
  create:   (data)       => api.post('/auth/register', data),
  update:   (id, data)   => api.put(`/usuarios/${id}`, data),
  remove:   (id)         => api.delete(`/usuarios/${id}`),
}

// ── Reservaciones ─────────────────────────────────────────────
export const reservacionService = {
  getAll:        (params)         => api.get('/reservaciones', { params }),
  getByFecha:    (fecha, params)  => api.get('/reservaciones/fecha', { params: { fecha, ...params } }),
  getHoy:        ()           => api.get('/reservaciones/hoy'),
  crear:         (data)       => api.post('/reservaciones', data),
  actualizar:    (id, data)   => api.put(`/reservaciones/${id}`, data),
  cambiarEstado: (id, estado) => api.patch(`/reservaciones/${id}/estado`, { estado }),
  eliminar:      (id)         => api.delete(`/reservaciones/${id}`),
}

// ── Reportes ──────────────────────────────────────────────────
export const reporteService = {
  getMovimientos: (params) => api.get('/reportes/movimientos', { params }),
  getVentas:      (params) => api.get('/reportes/ventas', { params }),
  getCostos:      (params) => api.get('/reportes/costos', { params }),
}

export default api