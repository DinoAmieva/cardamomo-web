import { defineStore } from 'pinia'
import { ref } from 'vue'
import { productoService } from '@/services/api'

export const useProductoStore = defineStore('producto', () => {
  const productos = ref([])
  const loading   = ref(false)

  async function fetchProductos() {
    loading.value = true
    try {
      const { data } = await productoService.getAll()
      productos.value = data
    } catch (e) {
      console.error('fetchProductos:', e)
    } finally {
      loading.value = false
    }
  }

  async function crearProducto(payload) {
    const { data } = await productoService.create(payload)
    productos.value.push(data)
    return data
  }

  async function actualizarProducto(id, payload) {
    const { data } = await productoService.update(id, payload)
    const idx = productos.value.findIndex(p => p.id === id)
    if (idx !== -1) productos.value[idx] = data
    return data
  }

  async function eliminarProducto(id) {
    await productoService.delete(id)
    productos.value = productos.value.filter(p => p.id !== id)
  }

  return { productos, loading, fetchProductos, crearProducto, actualizarProducto, eliminarProducto }
})