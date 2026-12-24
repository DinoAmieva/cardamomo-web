<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'

const router    = useRouter()
const route     = useRoute()
const authStore = useAuthStore()
const toast     = useToast()

const username  = ref('')
const password  = ref('')
const loading   = ref(false)
const error     = ref('')

onMounted(() => {
  if (route.query.expired === 'true') {
    toast.warning('Tu sesión ha expirado. Vuelve a ingresar.')
  }
})

async function ingresar() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = 'Ingresa tu usuario y contraseña.'
    return
  }
  loading.value = true
  try {
    await authStore.login(username.value.trim(), password.value)
    const redirect = route.query.redirect ?? '/dashboard'
    router.push(redirect)
  } catch (e) {
    const status = e.response?.status
    if (status === 401 || status === 403) {
      error.value = 'Usuario o contraseña incorrectos.'
    } else {
      error.value = 'No se pudo conectar con el servidor.'
      toast.error('Error de conexión. Verifica que el servidor esté activo.')
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <!-- Logo + título -->
      <div class="login-brand">
        <img
          src="@/assets/logo.jpg"
          alt="Cardamomo Garden"
          class="login-logo"
          onerror="this.style.display='none'"
        />
        <h1 class="login-title">Cardamomo Garden</h1>
        <p class="login-sub">Sistema de inventario</p>
      </div>

      <!-- Formulario -->
      <form class="login-form" @submit.prevent="ingresar">
        <div class="form-group">
          <label class="form-label" for="username">Usuario</label>
          <input
            id="username"
            v-model="username"
            type="text"
            class="form-input"
            :class="{ error: error }"
            placeholder="Tu nombre de usuario"
            autocomplete="username"
            autofocus
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="password">Contraseña</label>
          <input
            id="password"
            v-model="password"
            type="password"
            class="form-input"
            :class="{ error: error }"
            placeholder="••••••••"
            autocomplete="current-password"
          />
        </div>

        <p v-if="error" class="login-error">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {{ error }}
        </p>

        <button type="submit" class="btn btn-primary login-btn" :disabled="loading">
          <span v-if="loading" class="spinner" />
          <span v-else>Ingresar</span>
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  background-color: #F8F4E8;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.login-card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(74, 89, 52, 0.12);
  padding: 2.5rem 2rem;
  width: 100%;
  max-width: 380px;
}

.login-brand {
  text-align: center;
  margin-bottom: 2rem;
}

.login-logo {
  width: 72px;
  height: 72px;
  border-radius: 16px;
  object-fit: cover;
  margin-bottom: 1rem;
}

.login-title {
  font-family: var(--font-heading);
  font-size: 1.625rem;
  color: #4A5934;
  margin-bottom: 0.25rem;
}

.login-sub {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  letter-spacing: 0.03em;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.login-error {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.8125rem;
  color: var(--color-danger);
  background: rgba(192, 97, 58, 0.07);
  border: 1px solid rgba(192, 97, 58, 0.2);
  border-radius: var(--radius);
  padding: 0.5rem 0.75rem;
  margin: 0;
}

.login-btn {
  width: 100%;
  justify-content: center;
  margin-top: 0.5rem;
  padding: 0.625rem;
  font-size: 0.9375rem;
}
</style>