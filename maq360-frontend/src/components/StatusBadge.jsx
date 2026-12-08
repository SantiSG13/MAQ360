/*
  StatusBadge.jsx
  ===============
  Componente reutilizable para mostrar de forma uniforme
  el estado operativo o la criticidad de una máquina.
*/

import './StatusBadge.css';

const ESTILOS_POR_VALOR = {
  OPERATIVA: { label: 'Operativa', className: 'badge--operativa' },
  EN_ESPERA_MANTENIMIENTO: { label: 'En espera de mantenimiento', className: 'badge--espera' },
  EN_MANTENIMIENTO: { label: 'En mantenimiento', className: 'badge--mantenimiento' },
  FUERA_DE_SERVICIO: { label: 'Fuera de servicio', className: 'badge--fuera-servicio' },
  BAJA: { label: 'Baja', className: 'badge--criticidad-baja' },
  MEDIA: { label: 'Media', className: 'badge--criticidad-media' },
  ALTA: { label: 'Alta', className: 'badge--criticidad-alta' },
};

function StatusBadge({ value }) {
  const config = ESTILOS_POR_VALOR[value] || {
    label: value,
    className: 'badge--criticidad-baja',
  };

  return <span className={`badge ${config.className}`}>{config.label}</span>;
}

export default StatusBadge;
