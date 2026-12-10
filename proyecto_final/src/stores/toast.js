import { reactive } from 'vue'

const toasts = reactive([])
const timers = new Map()
let nextId = 1

/**
 * Composable para gestionar notificaciones emergentes de tipo Toast en la interfaz.
 */
export function useToast() {
  /**
   * Elimina una notificación toast por su ID.
   * @param {number} id - Identificador del toast
   */
  function remove(id) {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.delete(id)
    }
    const idx = toasts.findIndex(t => t.id === id)
    if (idx !== -1) toasts.splice(idx, 1)
  }

  /**
   * Muestra un nuevo mensaje toast emergente.
   * @param {string} message - Texto del mensaje
   * @param {'info'|'success'|'error'} type - Tipo de notificación
   * @param {number} duration - Duración en milisegundos
   */
  function show(message, type = 'info', duration = 4000) {
    if (!message) return null
    const id = nextId++
    toasts.push({ id, message, type })
    const timer = setTimeout(() => remove(id), duration)
    timers.set(id, timer)
    return id
  }

  return {
    toasts,
    show,
    remove,
    success: (msg, duration = 4000) => show(msg, 'success', duration),
    error: (msg, duration = 5000) => show(msg, 'error', duration),
    info: (msg, duration = 3500) => show(msg, 'info', duration),
  }
}
