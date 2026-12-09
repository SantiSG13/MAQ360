import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, ChevronsUpDown, LogOut } from 'lucide-react';
import './UserMenu.css';

const roles = { ADMINISTRADOR: 'Jefe de planta', TECNICO: 'Técnico', OPERARIO: 'Operador', SUPER_ADMIN: 'Superadministrador' };

export default function UserMenu({ usuario, empresa, onLogout, visible = true }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 12, bottom: 12 });
  const trigger = useRef(null);
  const menu = useRef(null);
  const logout = useRef(null);
  const id = useId();
  const name = usuario?.nombreCompleto || 'Usuario';
  const role = roles[usuario?.rol] || 'Usuario';
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const company = usuario?.rol === 'SUPER_ADMIN' ? null : empresa?.nombre;
  const isOpen = open && visible;

  // Reset the transient menu when its mobile drawer closes.
  const [previousVisible, setPreviousVisible] = useState(visible);
  if (previousVisible !== visible) {
    setPreviousVisible(visible);
    if (!visible) setOpen(false);
  }

  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const rect = trigger.current.getBoundingClientRect();
      setPosition({ left: Math.max(12, Math.min(rect.left, window.innerWidth - 292)), bottom: window.innerHeight - rect.top + 10 });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(trigger.current);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    logout.current?.focus();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const outside = (event) => {
      if (!trigger.current?.contains(event.target) && !menu.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [isOpen]);

  return <>
    <button ref={trigger} type="button" className={`sidebar__profile ${isOpen ? 'sidebar__profile--open' : ''}`}
      aria-label={`Menú de ${name}, ${role}`} aria-haspopup="menu" aria-expanded={isOpen} aria-controls={isOpen ? id : undefined}
      onClick={() => setOpen((value) => !value)} onKeyDown={(event) => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); }
      }}>
      <span className="sidebar__avatar">{initials}</span>
      <span className="sidebar__profile-copy"><b>{name}</b><small>{role}</small></span>
      <ChevronsUpDown className="sidebar__profile-chevron" size={15} />
    </button>
    {isOpen && createPortal(<div ref={menu} className="user-menu" style={position} id={id} role="menu" aria-label="Menú de usuario"
      onKeyDown={(event) => {
        if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) { event.preventDefault(); logout.current?.focus(); }
        if (event.key === 'Tab') {
          if (event.shiftKey) event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}>
      <div className="user-menu__identity" role="presentation"><span className="user-menu__caption">TU SESIÓN</span><b>{name}</b><span>{role}</span>
        {company && <small><Building2 size={13} />{company}</small>}
      </div>
      <button ref={logout} type="button" role="menuitem" className="user-menu__logout" onClick={() => { setOpen(false); onLogout(); }}><LogOut size={17} />Cerrar sesión</button>
    </div>, document.body)}
  </>;
}
