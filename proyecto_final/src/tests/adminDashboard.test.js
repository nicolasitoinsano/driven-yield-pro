import { describe, expect, it } from 'vitest'
import { citasParaFecha, crearSerieVentas, resumenOperativo } from '../utils/adminDashboard'

const citas = [
  { id: 1, fecha: '2026-12-08', estado: 'completada', monto: 120000 },
  { id: 2, fecha: '2026-12-10', estado: 'pendiente', monto: 90000 },
  { id: 3, fecha: '2026-12-10', estado: 'completada', monto: 180000 },
  { id: 4, fecha: '2026-12-10', estado: 'cancelada', monto: 50000 },
]

describe('Dashboard administrativo por fecha', () => {
  it('muestra las citas del día seleccionado', () => {
    expect(citasParaFecha(citas, '2026-12-10').map(cita => cita.id)).toEqual([2, 3, 4])
  })

  it('cuenta ventas solo de citas completadas y calcula el ticket promedio', () => {
    expect(resumenOperativo(citas, '2026-12-10')).toEqual({
      citas: 3,
      atendidas: 1,
      pendientes: 1,
      ventas: 180000,
      ticketPromedio: 180000,
    })
  })

  it('crea una serie continua de ventas para el gráfico', () => {
    const serie = crearSerieVentas(citas, '2026-12-10', 3)
    expect(serie.map(dia => dia.fecha)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10'])
    expect(serie.map(dia => dia.ventas)).toEqual([120000, 0, 180000])
  })
})
