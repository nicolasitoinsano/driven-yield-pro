import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AgendarView from '../views/AgendarView.vue'
import { useAuthStore } from '../stores/auth'
import { useCitasStore } from '../stores/citas'
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {}, params: {} }), useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
const futureDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
const next = () => w.find('.step-actions button.btn-primary').trigger('click')
async function chooseServiceAndVehicle() {
  await w.find('.service-opt-card').trigger('click')
  await next()
  await w.get('input[placeholder="Ej: Toyota, Ford"]').setValue('Toyota')
  await w.get('input[placeholder="Ej: Mustang, Corolla"]').setValue('Corolla')
  await w.get('input[placeholder="YYYY"]').setValue('2022')
  await w.get('input[placeholder="ABC-123"]').setValue('ABC123')
  await next()
}
async function completeSchedule() {
  await chooseServiceAndVehicle()
  fetch.mockResolvedValueOnce(response(['09:00', '10:00']))
const fecha = futureDate()
await w.get('input[type="date"]').setValue(fecha)
await flushPromises()

expect(fetch.mock.calls.some(([url]) =>
  String(url).includes(`/citas/disponibilidad?fecha=${fecha}`)
)).toBe(true)
beforeEach(() => {
  vi.restoreAllMocks(); vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
})
describe('RF07 - Agendar citas', () => {
  it('RF07-01 carga servicios y permite seleccionar uno', async () => {
    await setup()
    expect(w.text()).toContain('Cambio de Aceite')
    await w.find('.service-opt-card').trigger('click')
    expect(w.find('.service-opt-card.selected').exists()).toBe(true)
  })
  it('RF07-02 permite avanzar al formulario de vehículo', async () => {
    await setup(); await w.find('.service-opt-card').trigger('click'); await next(); await flushPromises()
    expect(w.text()).toContain('DATOS DEL VEHÍCULO')
    expect(w.text()).toContain('Nuevo Vehículo')
  })
  it('RF07-03 consulta horarios disponibles al seleccionar fecha', async () => {
    await setup(); await chooseServiceAndVehicle()
    fetch.mockResolvedValueOnce(response(['09:00', '10:00']))
    await w.get('input[type="date"]').setValue('2026-12-04'); await flushPromises()
    expect(fetch.mock.calls.some(([url]) => String(url).includes('/citas/disponibilidad?fecha=2026-12-04'))).toBe(true)
    expect(w.get('select').text()).toContain('09:00')
  })
  it('RF07-04 envía la solicitud de cita mediante el store', async () => {
    await setup(); await completeSchedule()
    const submit = w.find('.step-actions button.btn-confirm')
    expect(submit.exists()).toBe(true)
    await submit.trigger('click'); await flushPromises()
    expect(citas.agregarCita).toHaveBeenCalledWith(expect.objectContaining({ servicio: 'Cambio de Aceite', marca: 'Toyota', modelo: 'Corolla', placa: 'ABC123' }))
  })
  it('RF07-05 presenta confirmación cuando el store confirma el agendamiento', async () => {
    await setup(); await completeSchedule()
    await w.find('.step-actions button.btn-confirm').trigger('click'); await flushPromises()
    expect(w.text()).toContain('SECUENCIA COMPLETADA')
  })
})
