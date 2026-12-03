import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ToastContainer from '../components/ToastContainer.vue'
import AgendarView from '../views/AgendarView.vue'
import { useToast } from '../stores/toast'
import { useAuthStore } from '../stores/auth'
import { useCitasStore } from '../stores/citas'

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {}, params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

describe('Notificaciones emergentes (Toast)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
    const { toasts, remove } = useToast()
    ;[...toasts].forEach(t => remove(t.id))
  })

  afterEach(() => {
    const { toasts, remove } = useToast()
    ;[...toasts].forEach(t => remove(t.id))
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('muestra notificaciones emergentes de éxito, error e info con IDs únicos', async () => {
    const wrapper = mount(ToastContainer)
    const toast = useToast()

    toast.success('Acceso concedido')
    toast.error('Credenciales incorrectas')
    toast.info('Sesión cerrada.')
    await flushPromises()

    const items = wrapper.findAll('[role="alert"]')
    expect(items).toHaveLength(3)
    expect(items[0].classes()).toContain('success')
    expect(items[0].text()).toContain('Acceso concedido')
    expect(items[1].classes()).toContain('error')
    expect(items[1].text()).toContain('Credenciales incorrectas')
    expect(items[2].classes()).toContain('info')
    expect(items[2].text()).toContain('Sesión cerrada.')
  })

  it('permite cerrar manualmente una notificación emergente y se auto-oculta al expirar', async () => {
    const wrapper = mount(ToastContainer)
    const toast = useToast()

    toast.error('Error temporal', 5000)
    toast.success('Cita agendada', 3000)
    await flushPromises()

    expect(wrapper.findAll('[role="alert"]')).toHaveLength(2)

    await wrapper.find('.toast-close').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('Cita agendada')

    vi.advanceTimersByTime(3000)
    await flushPromises()
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(0)
  })

  it('emite notificación emergente al agendar una cita exitosamente o cuando falla', async () => {
    vi.useRealTimers()
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ id: 1, nombre: 'Cambio de Aceite', categoria: 'Mantenimiento', precio: 50000, duracion: '30 min', descripcion: 'Servicio' }],
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ vehiculos: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ['10:00'] })
    )

    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.user = { id: 1, nombre: 'Cliente', name: 'Cliente', role: 'cliente' }
    auth.token = 'token'

    const citas = useCitasStore()
    citas.agregarCita = vi.fn().mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false, error: 'Horario no disponible' })

    const toast = useToast()
    const wrapper = mount(AgendarView, {
      global: { plugins: [pinia], stubs: { 'router-link': true } },
    })
    await flushPromises()

    await wrapper.find('.service-opt-card').trigger('click')
    await wrapper.find('.step-actions button.btn-primary').trigger('click')
    await wrapper.get('input[placeholder="Ej: Toyota, Ford"]').setValue('Mazda')
    await wrapper.get('input[placeholder="Ej: Mustang, Corolla"]').setValue('3')
    await wrapper.get('input[placeholder="YYYY"]').setValue('2023')
    await wrapper.get('input[placeholder="ABC-123"]').setValue('XYZ987')
    await wrapper.find('.step-actions button.btn-primary').trigger('click')

    const futureDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
    await wrapper.get('input[type="date"]').setValue(futureDate)
    await flushPromises()
    await wrapper.find('.time-slot').trigger('click')
    await wrapper.find('.step-actions button.btn-primary').trigger('click')

    const submitBtn = wrapper.findAll('.step-actions button.btn-primary').at(-1)
    await submitBtn.trigger('click')
    await flushPromises()
    expect(toast.toasts.some(t => t.type === 'success' && t.message.includes('Cita agendada'))).toBe(true)

    await submitBtn.trigger('click')
    await flushPromises()
    expect(toast.toasts.some(t => t.type === 'error' && t.message.includes('Horario no disponible'))).toBe(true)
  })
})
