export const maintenanceIndicators = [
  ['PENDIENTE', 'Pendientes'], ['EN_PROGRESO', 'En progreso'],
  ['EN_REVISION', 'En revisión'], ['COMPLETADA', 'Finalizados'],
];

export function countMaintenanceStates(orders) {
  return orders.filter(order => order.tipo === 'MANTENIMIENTO').reduce((counts, order) => {
    counts[order.estado] = (counts[order.estado] || 0) + 1;
    return counts;
  }, {});
}

// Date-only values are calendar dates, not instants in the browser's timezone.
export function formatMaintenanceDate(value) {
  return value ? new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`)) : 'Sin fecha límite';
}
