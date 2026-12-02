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
import { AlertTriangle, Building2, CalendarClock, ClipboardList, Cog, Cpu, Home, LogOut, Menu, UsersRound, Wrench, X } from 'lucide-react';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import './MainLayout.css';

function MainLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { empresaActual } = useEmpresa();
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const cerrarMenu = () => setMenuAbierto(false);

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <div className="layout">
      {/* Fondo oscuro para cerrar el menú en pantallas pequeñas */}
      <div
        className={`sidebar-backdrop ${menuAbierto ? 'sidebar-backdrop--visible' : ''}`}
        onClick={cerrarMenu}
      />

      {/* Menú lateral izquierdo */}
      <aside className={`sidebar ${menuAbierto ? 'sidebar--open' : ''}`}>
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
            <span className="sidebar__section-label">Plataforma</span>

            <NavLink
              to="/inicio"
              end
              onClick={cerrarMenu}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
              }
            >
              <Home size={18} />
              <span>Inicio</span>
            </NavLink>

            <NavLink
              to={usuario?.rol === 'ADMINISTRADOR' ? '/tareas' : '/reportes-fallas'}
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              {usuario?.rol === 'ADMINISTRADOR' ? <ClipboardList size={18} /> : <AlertTriangle size={18} />}
              <span>{usuario?.rol === 'ADMINISTRADOR' ? 'Operadores' : 'Reporte de fallas'}</span>
            </NavLink>

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink to="/reportes-fallas" onClick={cerrarMenu} className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}>
              <AlertTriangle size={18} /><span>Reportes recibidos</span>
            </NavLink>}

            <NavLink
              to="/maquinas"
              onClick={cerrarMenu}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
              }
            >
              <Cog size={18} />
              <span>Maquinaria</span>
            </NavLink>

            {usuario?.rol === 'TECNICO' && <NavLink
              to="/mis-mantenimientos"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <Wrench size={18} />
              <span>Mis mantenimientos</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink
              to="/programacion"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <CalendarClock size={18} />
              <span>Horarios de operadores</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink
              to="/preventivos"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <CalendarClock size={18} />
              <span>Planes preventivos</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink
              to="/mantenimientos"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <Wrench size={18} />
              <span>Mantenimientos</span>
            </NavLink>}

            {usuario?.rol === 'ADMINISTRADOR' && <NavLink
              to="/equipo"
              onClick={cerrarMenu}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <UsersRound size={18} />
              <span>Equipo</span>
            </NavLink>}
          </nav>
        </div>

        <div className="sidebar__footer">
          <p>MAQ360 Industrial SaaS</p>
          <p>Versión en desarrollo</p>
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
            <span className="topbar__title">Gestión de Mantenimiento Industrial</span>
          </div>

          {/* La empresa activa proviene del perfil autenticado, nunca de una selección local. */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="topbar__empresa">
              <Building2 size={16} className="topbar__empresa-icon" />
              <span className="topbar__empresa-label">{empresaActual?.nombre || 'Empresa'}</span>
            </div>

            <button
              type="button"
              onClick={manejarCerrarSesion}
              title="Cerrar sesión"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                color: '#fca5a5',
                border: '1px solid rgba(239, 68, 68, 0.28)',
                borderRadius: '0.5rem',
                padding: '0.42rem 0.75rem',
                fontSize: '0.85rem',
                fontWeight: 500,
              }}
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
