import { defineStore } from 'pinia'
import { ref } from 'vue'
import { insumoService } from '@/services/api'

export const useInsumoStore = defineStore('insumo', () => {
  const insumos  = ref([])
  const alertas  = ref([])
  const loading  = ref(false)

  async function fetchInsumos() {
    loading.value = true
    try {
      const { data } = await insumoService.getAll()
      insumos.value = data
    } catch (e) {
      console.error('fetchInsumos:', e)
    } finally {
      loading.value = false
    }
  }

  async function fetchAlertas() {
    try {
      const { data } = await insumoService.getAlertas()
      alertas.value = data
    } catch (e) {
      console.error('fetchAlertas:', e)
    }
  }

  async function crearInsumo(payload) {
    const { data } = await insumoService.create(payload)
    insumos.value.push(data)
    return data
  }

  async function actualizarInsumo(id, payload) {
    const { data } = await insumoService.update(id, payload)
    const idx = insumos.value.findIndex(i => i.id === id)
    if (idx !== -1) insumos.value[idx] = data
    return data
  }

  async function eliminarInsumo(id) {
    await insumoService.delete(id)
    insumos.value = insumos.value.filter(i => i.id !== id)
  }

  return { insumos, alertas, loading, fetchInsumos, fetchAlertas, crearInsumo, actualizarInsumo, eliminarInsumo }
})