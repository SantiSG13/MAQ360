/*
  MainLayout.jsx
  ==============
  Layout principal de MAQ360.

  Proporciona una estructura SaaS consistente para todas las pantallas:
  - Barra lateral de navegación (Sidebar)
  - Barra superior (Topbar) con identificación de empresa
  - Área de contenido donde React Router renderiza la página activa vía <Outlet />
*/

import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AlertTriangle, Building2, CalendarClock, ChevronLeft, ClipboardList, Cog, Factory, Home, Menu, UsersRound, Wrench, X } from 'lucide-react';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import UserMenu from '../components/UserMenu';
import './MainLayout.css';

function MainLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [sidebarColapsado, setSidebarColapsado] = useState(false);
  const { empresaActual } = useEmpresa();
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const [esMovil, setEsMovil] = useState(() => window.matchMedia('(max-width: 850px)').matches);
  const abrirMenuRef = useRef(null);
  const cerrarMenuRef = useRef(null);
  const cerrarMenu = () => setMenuAbierto(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 850px)');
    const actualizar = () => { setEsMovil(media.matches); setMenuAbierto(false); };
    media.addEventListener('change', actualizar);
    return () => media.removeEventListener('change', actualizar);
  }, []);
  useEffect(() => {
    if (!menuAbierto || !esMovil) return;
    cerrarMenuRef.current?.focus();
    const escape = (event) => {
      if (event.key === 'Escape') { setMenuAbierto(false); abrirMenuRef.current?.focus(); }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [menuAbierto, esMovil]);

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navigate('/login', { replace: true });
  };


  return (
    <div className={`layout ${sidebarColapsado ? 'layout--collapsed' : ''}`}>
      {/* Fondo oscuro para cerrar el menú en pantallas pequeñas */}
      <div
        className={`sidebar-backdrop ${menuAbierto ? 'sidebar-backdrop--visible' : ''}`}
        onClick={cerrarMenu}
      />

      {/* Menú lateral izquierdo */}
      <aside inert={esMovil && !menuAbierto ? true : undefined} className={`sidebar ${menuAbierto ? 'sidebar--open' : ''} ${sidebarColapsado ? 'sidebar--collapsed' : ''}`}>
        <div>
          <div className="sidebar__header">
            <BrandLogo className="sidebar__brand" />

            <button type="button" className="sidebar__collapse-btn" onClick={() => setSidebarColapsado((actual) => !actual)} aria-expanded={!sidebarColapsado} aria-label={sidebarColapsado ? 'Expandir menú lateral' : 'Contraer menú lateral'} title={sidebarColapsado ? 'Expandir menú' : 'Contraer menú'}>
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              ref={cerrarMenuRef}
              className="sidebar__close-btn"
              onClick={cerrarMenu}
              aria-label="Cerrar menú"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="sidebar__nav" aria-label="Navegación principal">

            <NavLink
              to="/inicio"
              end
              onClick={cerrarMenu}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
              }
              title="Inicio"
            >
              <Home size={18} />
              <span>Inicio</span>
            </NavLink>

            {usuario?.rol !== 'TECNICO' && <NavLink
              to={usuario?.rol === 'ADMINISTRADOR' ? '/tareas' : '/reportes-fallas'}
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              title={usuario?.rol === 'ADMINISTRADOR' ? 'Operadores' : 'Mis reportes'}
            >
              {usuario?.rol === 'ADMINISTRADOR' ? <ClipboardList size={18} /> : <AlertTriangle size={18} />}
              <span>{usuario?.rol === 'ADMINISTRADOR' ? 'Operadores' : 'Mis reportes'}</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink
              to="/programacion"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              title="Horarios de operadores"
            >
              <CalendarClock size={18} />
              <span>Horarios de operadores</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink to="/reportes-fallas" onClick={cerrarMenu} className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`} title="Reportes recibidos">
              <AlertTriangle size={18} /><span>Reportes recibidos</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink
              to="/maquinas"
              onClick={cerrarMenu}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
              }
              title="Maquinaria"
            >
              <Cog size={18} />
              <span>Maquinaria</span>
            </NavLink>}

            {usuario?.rol === 'TECNICO' && <NavLink
              to="/mis-mantenimientos"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              title="Mis mantenimientos"
            >
              <Wrench size={18} />
              <span>Mis mantenimientos</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <>
              <NavLink
              to="/mantenimientos"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              title="Mantenimientos"
            >
              <Wrench size={18} />
              <span>Mantenimientos</span>
              </NavLink>

              <NavLink
              to="/equipo"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              title="Equipo"
            >
              <UsersRound size={18} />
              <span>Equipo</span>
              </NavLink>
            </>}
          </nav>
        </div>

        <div className="sidebar__footer">
          <UserMenu usuario={usuario} empresa={empresaActual} onLogout={manejarCerrarSesion} visible={!esMovil || menuAbierto} />
          <div className="sidebar__footer-brand"><BrandLogo variant="wordmark" /></div>
        </div>
      </aside>

      {/* Columna derecha: Topbar + Contenido */}
      <div className="layout__main">
        <div className="topbar-frame">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              ref={abrirMenuRef}
              aria-expanded={menuAbierto}
              className="topbar__menu-btn"
              onClick={() => setMenuAbierto(true)}
              aria-label="Abrir menú"
            >
              <Menu size={22} />
            </button>
            <div className="topbar__identity"><span className="topbar__identity-mark"><Factory size={15}/></span><div><b>Centro de planta</b><small>Gestión industrial MAQ360</small></div></div>
          </div>

          {/* La empresa activa proviene del perfil autenticado, nunca de una selección local. */}
          {usuario?.rol !== 'SUPER_ADMIN' && <div className="topbar__empresa" title={empresaActual?.nombre || 'Empresa no disponible'}>
            <span className="topbar__empresa-mark"><Building2 size={18} /></span>
            <div><small>Tu empresa</small><span className="topbar__empresa-label">{empresaActual?.nombre || 'Empresa no disponible'}</span></div>
          </div>}
        </header>
        </div>

        <main className="layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
