import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  build: {
    outDir:    'dist',
    target:    'esnext',
    sourcemap: false,
  },
  esbuild: {
    // Remove leftover debugger statements in production.
    // console.* silencing is handled at runtime in main.js so console.error is preserved.
    drop: mode === 'production' ? ['debugger'] : [],
  },
}))
