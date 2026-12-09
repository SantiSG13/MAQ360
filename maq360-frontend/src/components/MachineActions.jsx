import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

export default function MachineActions({ maquina, puedeVer, esJefe, disabled, onDelete }) {
  const [position, setPosition] = useState(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const id = useId();
  const open = () => {
    const rect = trigger.current.getBoundingClientRect();
    const height = esJefe ? 145 : 55;
    setPosition({ left: Math.max(8, Math.min(rect.right - 220, window.innerWidth - 228)), top: rect.bottom + height < window.innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - height - 6) });
  };
  const close = (restoreFocus = false) => { setPosition(null); if (restoreFocus) trigger.current?.focus(); };

  useEffect(() => {
    if (!position) return;
    menu.current?.querySelector('[role="menuitem"]')?.focus();
    const outside = (event) => {
      if (!menu.current?.contains(event.target) && !trigger.current?.contains(event.target)) setPosition(null);
    };
    const dismiss = () => setPosition(null);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    window.addEventListener('resize', dismiss);
    const scroll = (event) => { if (!menu.current?.contains(event.target)) dismiss(); };
    window.addEventListener('scroll', scroll, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', scroll, true);
    };
  }, [position]);

  return <>
    <button ref={trigger} type="button" className="icon-btn" aria-label={`Acciones de ${maquina.nombre}`} aria-haspopup="menu" aria-expanded={!!position} aria-controls={position ? id : undefined} disabled={disabled}
      onClick={() => position ? close() : open()} onKeyDown={(event) => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); open(); } }}><MoreHorizontal size={19}/></button>
    {position && createPortal(<div ref={menu} id={id} role="menu" aria-label={`Acciones de ${maquina.nombre}`} className="machine-actions-menu" style={position} onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
      if (event.key === 'Tab') { if (event.shiftKey) event.preventDefault(); close(true); }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const items = [...menu.current.querySelectorAll('[role="menuitem"]')];
        const current = items.indexOf(document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
        items[next]?.focus();
      }
    }}>
      {puedeVer && <Link role="menuitem" to={`/maquinas/${maquina.id}`} onClick={() => close()}><Eye size={16}/>Ver ficha técnica</Link>}
      {esJefe && <><Link role="menuitem" to={`/maquinas/${maquina.id}/editar`} onClick={() => close()}><Pencil size={16}/>Editar máquina</Link><button role="menuitem" type="button" className="machine-actions-menu__danger" onClick={() => { close(); onDelete(maquina); }}><Trash2 size={16}/>Eliminar máquina</button></>}
    </div>, document.body)}
  </>;
}
