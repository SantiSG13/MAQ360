/*
  AppRoutes.jsx
  =============
  Configuración central de rutas de MAQ360 con React Router.
*/

import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import * as motion from 'motion/react-m';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import SuperAdminPage from '../pages/SuperAdminPage';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import MaquinaDetallePage from '../pages/MaquinaDetallePage';
import MaquinaFormPage from '../pages/MaquinaFormPage';
import MaquinasPage from '../pages/MaquinasPage';
import PasaporteDigitalPage from '../pages/PasaporteDigitalPage';
import WelcomePage from '../pages/WelcomePage';
import LandingPage from '../pages/LandingPage';
import RegisterPage from '../pages/RegisterPage';
import EquipoPage from '../pages/EquipoPage';
import OrdenesTrabajoPage from '../pages/OrdenesTrabajoPage';
import EmployeeDashboardPage from '../pages/EmployeeDashboardPage';
import OperadoresPage from '../pages/OperadoresPage';
import ProgramacionPage from '../pages/ProgramacionPage';
import ReportesFallasPage from '../pages/ReportesFallasPage';

function InicioPublico() {
  const { usuario, cargandoSesion } = useAuth();
  if (cargandoSesion) return <p role="status">Verificando sesión…</p>;
  if (!usuario) return <LandingPage />;
  return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/inicio'} replace />;
}

function RutaAutenticada({ rol, roles }) {
  const { usuario, cargandoSesion } = useAuth();
  if (cargandoSesion) return <p role="status">Verificando sesión…</p>;
  if (!usuario) return <Navigate to="/login" replace />;
  if ((rol && usuario.rol !== rol) || (roles && !roles.includes(usuario.rol))) {
    return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/inicio'} replace />;
  }
  return <Outlet />;
}

function RutasAnimadas() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={['/login', '/registro'].includes(location.pathname) ? 'auth' : location.pathname}
        className="route-transition"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
      <Routes location={location}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
        </Route>
        <Route path="/" element={<InicioPublico />} />
        {/* Ruta pública independiente para escaneo QR en planta */}
        <Route path="/pasaporte/:qrId" element={<PasaporteDigitalPage />} />

        <Route element={<RutaAutenticada rol="SUPER_ADMIN" />}>
          <Route path="/super-admin" element={<SuperAdminPage />} />
        </Route>

        {/* Rutas administrativas dentro del Layout SaaS */}
        <Route element={<RutaAutenticada roles={['ADMINISTRADOR', 'TECNICO', 'OPERARIO']} />}>
          <Route element={<MainLayout />}>
          <Route path="/inicio" element={<DashboardEmpresa />} />
          <Route element={<RutaAutenticada rol="ADMINISTRADOR" />}>
            <Route path="/maquinas" element={<MaquinasPage />} />
            <Route path="/programacion" element={<ProgramacionPage />} />
          </Route>
          <Route path="/maquinas/:id" element={<MaquinaDetallePage />} />
          <Route path="/tareas" element={<VistaTareas />} />
          <Route element={<RutaAutenticada roles={['ADMINISTRADOR', 'OPERARIO']} />}>
            <Route path="/reportes-fallas" element={<ReportesFallasPage />} />
          </Route>
          <Route element={<RutaAutenticada rol="ADMINISTRADOR" />}>
            <Route path="/mantenimientos" element={<OrdenesTrabajoPage soloMantenimiento />} />
            <Route path="/preventivos" element={<Navigate to="/mantenimientos" replace />} />
          </Route>
          <Route element={<RutaAutenticada rol="TECNICO" />}>
            <Route path="/mis-mantenimientos" element={<OrdenesTrabajoPage soloMantenimiento />} />
          </Route>
          <Route element={<RutaAutenticada rol="ADMINISTRADOR" />}>
            <Route path="/maquinas/nueva" element={<MaquinaFormPage />} />
            <Route path="/maquinas/:id/editar" element={<MaquinaFormPage />} />
          </Route>
          <Route element={<RutaAutenticada rol="ADMINISTRADOR" />}>
            <Route path="/equipo" element={<EquipoPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Route>
        </Route>
      </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function DashboardEmpresa() {
  const { usuario } = useAuth();
  return usuario?.rol === 'ADMINISTRADOR' ? <WelcomePage /> : <EmployeeDashboardPage />;
}

function VistaTareas() {
  const { usuario } = useAuth();
  if (usuario?.rol === 'TECNICO') return <Navigate to="/mis-mantenimientos" replace />;
  return usuario?.rol === 'ADMINISTRADOR' ? <OperadoresPage /> : <OrdenesTrabajoPage />;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <RutasAnimadas />
    </BrowserRouter>
  );
}

export default AppRoutes;
