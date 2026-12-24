import { reactive } from 'vue'

// Singleton — estado compartido por todas las instancias del composable
const _state = reactive({
  show:         false,
  title:        '',
  message:      '',
  confirmLabel: 'Confirmar',
  cancelLabel:  'Cancelar',
  variant:      'default',
  resolve:      null,
})

export function useConfirm() {
  function confirm(options = {}) {
    _state.title        = options.title        ?? '¿Confirmar acción?'
    _state.message      = options.message      ?? ''
    _state.confirmLabel = options.confirmLabel ?? 'Confirmar'
    _state.cancelLabel  = options.cancelLabel  ?? 'Cancelar'
    _state.variant      = options.variant      ?? 'default'
    _state.show         = true

    return new Promise(resolve => {
      _state.resolve = resolve
    })
  }

  function accept() {
    _state.show = false
    _state.resolve?.(true)
    _state.resolve = null
  }

  function dismiss() {
    _state.show = false
    _state.resolve?.(false)
    _state.resolve = null
  }

  return { state: _state, confirm, accept, dismiss }
}