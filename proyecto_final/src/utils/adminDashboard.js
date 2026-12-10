function localDateKey(date) {
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 10)
}

function parseDateKey(value) {
  const [year, month, day] = String(value).split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function amountForCompleted(citas) {
  return citas
    .filter(cita => cita.estado === 'completada')
    .reduce((total, cita) => total + (Number(cita.monto) || 0), 0)
}

export function citasParaFecha(citas, fecha) {
  return citas.filter(cita => cita.fecha === fecha)
}

export function crearSerieVentas(citas, fechaFinal, dias = 7) {
  const end = parseDateKey(fechaFinal)
  return Array.from({ length: dias }, (_, index) => {
    const current = new Date(end)
    current.setDate(end.getDate() - (dias - 1 - index))
    const fecha = localDateKey(current)
    const citasDelDia = citasParaFecha(citas, fecha)
    return {
      fecha,
      etiqueta: current.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric' }),
      citas: citasDelDia.length,
      ventas: amountForCompleted(citasDelDia),
    }
  })
}

export function resumenOperativo(citas, fecha) {
  const citasDelDia = citasParaFecha(citas, fecha)
  const atendidas = citasDelDia.filter(cita => cita.estado === 'completada')
  const activas = citasDelDia.filter(cita => !['completada', 'cancelada'].includes(cita.estado))
  const ventas = amountForCompleted(citasDelDia)
  return {
    citas: citasDelDia.length,
    atendidas: atendidas.length,
    pendientes: activas.length,
    ventas,
    ticketPromedio: atendidas.length ? ventas / atendidas.length : 0,
  }
}
