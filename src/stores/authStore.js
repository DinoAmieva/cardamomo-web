import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { jwtDecode } from 'jwt-decode'
import api from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(sessionStorage.getItem('token') ?? null)
  const user  = ref(JSON.parse(sessionStorage.getItem('user') ?? 'null'))

  // Si hay token y el rol almacenado es el fallback genérico, re-decodificar
  if (token.value && user.value) {
    try {
      const decoded    = jwtDecode(token.value)
      const rolToken   = decoded.rol ?? decoded.role ?? decoded.roles?.[0]
      if (rolToken && rolToken !== user.value.rol) {
        user.value.rol = rolToken
        sessionStorage.setItem('user', JSON.stringify(user.value))
      }
    } catch { /* token inválido, se limpiará en el siguiente request 401 */ }
  }

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin         = computed(() => user.value?.rol === 'ADMIN' || user.value?.role === 'ADMIN')

  async function login(username, password) {
    const { data } = await api.post('/auth/login', { username, password })
    const raw = data.token ?? data.accessToken ?? data.jwt
    if (!raw) throw new Error('Token no recibido del servidor.')

    token.value = raw
    sessionStorage.setItem('token', raw)

    // Prefiere los campos que el backend devuelve en el body de la respuesta
    let decoded = {}
    try { decoded = jwtDecode(raw) } catch { /* ignorar */ }

    user.value = {
      username: data.username ?? decoded.sub ?? decoded.username ?? username,
      rol:      data.rol      ?? decoded.rol ?? decoded.role ?? decoded.roles?.[0] ?? 'USER',
    }
    sessionStorage.setItem('user', JSON.stringify(user.value))
  }

  function logout(router) {
    token.value = null
    user.value  = null
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    if (router) router.push('/login')
  }

  return { token, user, isAuthenticated, isAdmin, login, logout }
})