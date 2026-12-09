export const reportStates = { PENDIENTE:'Pendiente de revisión', INFORMATIVO:'Resuelto como informativo', CONVERTIDO:'Convertido en mantenimiento' };
export const reportTypes = { MAQUINARIA:'Problema de maquinaria', INFORMATIVO:'Novedad informativa' };
export const reportUrgencies = { BAJA:'Baja', MEDIA:'Media', ALTA:'Alta', URGENTE:'Urgente' };
export const weekDays = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

// Same recurring day notation used by the existing programming form; no attendance inference.
export function scheduledDays(text = '') {
  const clean = text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const names = ['lunes','martes','miercoles','jueves','viernes','sabado','domingo'];
  if (/todos|diario|cada dia/.test(clean)) return new Set([0,1,2,3,4,5,6]);
  const days = new Set();
  const range = /(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*(?:a|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)/g;
  for (const match of clean.matchAll(range)) {
    let day = names.indexOf(match[1]);
    const end = names.indexOf(match[2]);
    while (true) { days.add(day); if (day === end) break; day = (day + 1) % 7; }
  }
  const rest = clean.replace(range,' ');
  names.forEach((name,index) => { if (new RegExp(`\\b${name}\\b`).test(rest)) days.add(index); });
  return days;
}

export function reportDate(value) {
  if (!value) return 'Fecha no registrada';
  // API LocalDateTime values represent Bogotá plant time. Explicit offsets are preserved.
  const instant = /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}-05:00`;
  return new Intl.DateTimeFormat('es-CO',{ day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'America/Bogota' }).format(new Date(instant));
}
