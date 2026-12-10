import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AgendarView from '../views/AgendarView.vue'
import { useAuthStore } from '../stores/auth'
import { useCitasStore } from '../stores/citas'

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {}, params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() })
}))

const response = (data = {}, ok = true) => ({ ok, json: async () => data })
const futureDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}

let wrapper
let citas

async function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  auth.user = { id: 2, nombre: 'Cliente', name: 'Cliente', phone: '3001234567', role: 'cliente' }
  auth.token = 'token-prueba'
  citas = useCitasStore()
  citas.agregarCita = vi.fn().mockResolvedValue({ ok: true })

  fetch
    .mockResolvedValueOnce(response([]))
    .mockResolvedValueOnce(response([
      { nombre: 'Cambio de Aceite', precio: 80000, descripcion: 'Mantenimiento', categoria: 'Mantenimiento' }
    ]))
    .mockResolvedValueOnce(response({ vehiculos: [] }))

  wrapper = mount(AgendarView, {
    global: { plugins: [pinia], stubs: { 'router-link': { template: '<a><slot /></a>' } } }
  })
  await flushPromises()
  return wrapper
}

const next = (w) => w.find('.step-actions button.btn-primary').trigger('click')

async function chooseServiceAndVehicle(w) {
  await w.find('.service-opt-card').trigger('click')
  await next(w)
  await w.get('input[placeholder="Ej: Toyota, Ford"]').setValue('Toyota')
  await w.get('input[placeholder="Ej: Mustang, Corolla"]').setValue('Corolla')
  await w.get('input[placeholder="YYYY"]').setValue('2022')
  await w.get('input[placeholder="ABC-123"]').setValue('ABC123')
  await next(w)
}

async function completeSchedule(w) {
  await chooseServiceAndVehicle(w)
  fetch.mockResolvedValueOnce(response(['09:00', '10:00']))
  const fecha = futureDate()
  await w.get('input[type="date"]').setValue(fecha)
  await flushPromises()
  await w.find('.time-slot').trigger('click')
  await next(w)
  return fecha
}

beforeEach(() => {
  vi.restoreAllMocks()
  vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
})

describe('RF07 - Agendar citas', () => {
  it('RF07-01 carga servicios y permite seleccionar uno', async () => {
    const w = await setup()
    expect(w.text()).toContain('Cambio de Aceite')
    await w.find('.service-opt-card').trigger('click')
    expect(w.find('.service-opt-card.selected').exists()).toBe(true)
  })

  it('RF07-02 permite avanzar al formulario de vehículo', async () => {
    const w = await setup()
    await w.find('.service-opt-card').trigger('click')
    await next(w)
    await flushPromises()
    expect(w.text()).toContain('DATOS DEL VEHÍCULO')
    expect(w.text()).toContain('Nuevo Vehículo')
  })

  it('RF07-03 consulta horarios disponibles al seleccionar fecha', async () => {
    const w = await setup()
    const fecha = await completeSchedule(w)
    expect(fetch.mock.calls.some(([url]) => String(url).includes(`/citas/disponibilidad?fecha=${fecha}`))).toBe(true)
    expect(w.text()).toContain('REVISIÓN DE')
  })

  it('RF07-04 envía la solicitud de cita mediante el store', async () => {
    const w = await setup()
    await completeSchedule(w)
    await w.find('.step-actions button.btn-confirm').trigger('click')
    await flushPromises()
    expect(citas.agregarCita).toHaveBeenCalledWith(expect.objectContaining({
      servicio: 'Cambio de Aceite', marca: 'Toyota', modelo: 'Corolla', placa: 'ABC123'
    }))
  })

  it('RF07-05 presenta confirmación cuando el store confirma el agendamiento', async () => {
    const w = await setup()
    await completeSchedule(w)
    await w.find('.step-actions button.btn-confirm').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('SECUENCIA COMPLETADA')
  })
})
