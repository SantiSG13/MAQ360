import './MaintenanceDisclosure.css';

// El contenido permanece montado: cerrar el panel no descarta campos ni borradores.
export default function MaintenanceDisclosure({ open, id, labelledBy, children }) {
  return <div id={id} role="region" aria-labelledby={labelledBy} aria-hidden={!open}
    inert={!open} className={`maintenance-disclosure${open ? ' is-open' : ''}`}>
    <div className="maintenance-disclosure__clip"><div>{children}</div></div>
  </div>;
}
