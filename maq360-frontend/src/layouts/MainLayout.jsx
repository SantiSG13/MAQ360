/*
  MainLayout.jsx
  ==============
  Layout principal de MAQ360.

  Proporciona una estructura SaaS consistente para todas las pantallas:
  - Barra lateral de navegación (Sidebar)
  - Barra superior (Topbar) con selector temporal de empresa activa
  - Área de contenido donde React Router renderiza la página activa vía <Outlet />
*/

import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AlertTriangle, Building2, CalendarClock, ChevronLeft, ClipboardList, Cog, Cpu, Factory, Home, LogOut, Menu, UsersRound, Wrench, X } from 'lucide-react';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import './MainLayout.css';

function MainLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [sidebarColapsado, setSidebarColapsado] = useState(false);
  const { empresaActual } = useEmpresa();
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const cerrarMenu = () => setMenuAbierto(false);

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navigate('/login', { replace: true });
  };

  const iniciales = usuario?.nombreCompleto?.trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || 'U';

  return (
    <div className={`layout ${sidebarColapsado ? 'layout--collapsed' : ''}`}>
      {/* Fondo oscuro para cerrar el menú en pantallas pequeñas */}
      <div
        className={`sidebar-backdrop ${menuAbierto ? 'sidebar-backdrop--visible' : ''}`}
        onClick={cerrarMenu}
      />

      {/* Menú lateral izquierdo */}
      <aside className={`sidebar ${menuAbierto ? 'sidebar--open' : ''} ${sidebarColapsado ? 'sidebar--collapsed' : ''}`}>
        <div>
          <div className="sidebar__header">
            <div className="sidebar__brand">
              <span className="sidebar__brand-icon">
                <Cpu size={24} />
              </span>
              <span>
                MAQ<span className="sidebar__brand-accent">360</span>
              </span>
            </div>

            <button type="button" className="sidebar__collapse-btn" onClick={() => setSidebarColapsado((actual) => !actual)} aria-label={sidebarColapsado ? 'Expandir menú lateral' : 'Contraer menú lateral'} title={sidebarColapsado ? 'Expandir menú' : 'Contraer menú'}>
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              className="sidebar__close-btn"
              onClick={cerrarMenu}
              aria-label="Cerrar menú"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="sidebar__nav" aria-label="Navegación principal">
            <span className="sidebar__section-label">PLANTA</span>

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
              title={usuario?.rol === 'ADMINISTRADOR' ? 'Operadores' : 'Reporte de fallas'}
            >
              {usuario?.rol === 'ADMINISTRADOR' ? <ClipboardList size={18} /> : <AlertTriangle size={18} />}
              <span>{usuario?.rol === 'ADMINISTRADOR' ? 'Operadores' : 'Reporte de fallas'}</span>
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
              <span className="sidebar__section-label sidebar__section-label--secondary">ADMINISTRACIÓN</span>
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
          <div className="sidebar__profile"><span className="sidebar__avatar">{iniciales}</span><div className="sidebar__profile-copy"><b>{usuario?.nombreCompleto || 'Usuario'}</b><small>{usuario?.rol === 'ADMINISTRADOR' ? 'Jefe de planta' : usuario?.rol === 'TECNICO' ? 'Técnico' : 'Operador'}</small></div><span className="sidebar__online" title="Sesión activa" /></div>
          <div className="sidebar__footer-brand"><Factory size={13}/><span>MAQ360 · INDUSTRIAL</span></div>
        </div>
      </aside>

      {/* Columna derecha: Topbar + Contenido */}
      <div className="layout__main">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="topbar__menu-btn"
              onClick={() => setMenuAbierto(true)}
              aria-label="Abrir menú"
            >
              <Menu size={22} />
            </button>
            <div className="topbar__identity"><span className="topbar__identity-mark"><Factory size={15}/></span><div><b>Centro de planta</b><small>Gestión industrial MAQ360</small></div></div>
          </div>

          {/* La empresa activa proviene del perfil autenticado, nunca de una selección local. */}
          <div className="topbar__actions">
            <div className="topbar__empresa">
              <Building2 size={16} className="topbar__empresa-icon" />
              <span className="topbar__empresa-label">{empresaActual?.nombre || 'Empresa'}</span>
            </div>

            <button
              type="button"
              className="topbar__logout"
              onClick={manejarCerrarSesion}
              title="Cerrar sesión"
            >
              <LogOut size={16} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </header>

        <main className="layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
