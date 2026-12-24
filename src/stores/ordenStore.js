import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ordenService } from '@/services/api'

export const useOrdenStore = defineStore('orden', () => {
  const ordenes    = ref([])
  const loading    = ref(false)
  const totalPages = ref(1)

  async function fetchOrdenes(params) {
    loading.value = true
    try {
      const { data } = await ordenService.getAll(params)
      if (data && typeof data === 'object' && 'content' in data) {
        ordenes.value    = data.content
        totalPages.value = data.totalPages ?? 1
      } else {
        ordenes.value    = Array.isArray(data) ? data : []
        totalPages.value = 1
      }
    } catch (e) {
      console.error('fetchOrdenes:', e)
    } finally {
      loading.value = false
    }
  }

  async function crearOrden(payload) {
    console.log('crearOrden payload:', JSON.stringify(payload))
    const { data } = await ordenService.create(payload)
    console.log('crearOrden response:', data)
    ordenes.value.unshift(data)
    return data
  }

  return { ordenes, loading, totalPages, fetchOrdenes, crearOrden }
})