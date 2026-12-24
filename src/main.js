import { createApp } from 'vue'

// Silence non-error console output in production builds
if (import.meta.env.PROD) {
  const noop = () => {}
  console.log   = noop
  console.debug = noop
  console.info  = noop
}
import { createPinia } from 'pinia'
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'
import './assets/main.css'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(Toast, {
  position:        'top-right',
  timeout:         3500,
  closeOnClick:    true,
  pauseOnHover:    true,
  hideProgressBar: false,
  maxToasts:       5,
})

app.mount('#app')