/*
  AppRoutes.jsx
  =============
  Configuración central de rutas de MAQ360 con React Router.
*/

import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import SuperAdminPage from '../pages/SuperAdminPage';
import MainLayout from '../layouts/MainLayout';
import MaquinaDetallePage from '../pages/MaquinaDetallePage';
import MaquinaFormPage from '../pages/MaquinaFormPage';
import MaquinasPage from '../pages/MaquinasPage';
import PasaporteDigitalPage from '../pages/PasaporteDigitalPage';
import WelcomePage from '../pages/WelcomePage';
import LandingPage from '../pages/LandingPage';
import RegisterPage from '../pages/RegisterPage';
import EquipoPage from '../pages/EquipoPage';

function InicioPublico() {
  const { usuario, cargandoSesion } = useAuth();
  if (cargandoSesion) return <p role="status">Verificando sesión…</p>;
  if (!usuario) return <LandingPage />;
  return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/maquinas'} replace />;
}

function RutaAutenticada({ rol, roles }) {
  const { usuario, cargandoSesion } = useAuth();
  if (cargandoSesion) return <p role="status">Verificando sesión…</p>;
  if (!usuario) return <Navigate to="/login" replace />;
  if ((rol && usuario.rol !== rol) || (roles && !roles.includes(usuario.rol))) {
    return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/'} replace />;
  }
  return <Outlet />;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/" element={<InicioPublico />} />
        {/* Ruta pública independiente para escaneo QR en planta */}
        <Route path="/pasaporte/:qrId" element={<PasaporteDigitalPage />} />

        <Route element={<RutaAutenticada rol="SUPER_ADMIN" />}>
          <Route path="/super-admin" element={<SuperAdminPage />} />
        </Route>

        {/* Rutas administrativas dentro del Layout SaaS */}
        <Route element={<RutaAutenticada roles={['ADMINISTRADOR', 'TECNICO', 'OPERARIO']} />}>
          <Route element={<MainLayout />}>
          <Route path="/inicio" element={<WelcomePage />} />
          <Route path="/maquinas" element={<MaquinasPage />} />
          <Route path="/maquinas/nueva" element={<MaquinaFormPage />} />
          <Route path="/maquinas/:id" element={<MaquinaDetallePage />} />
          <Route path="/maquinas/:id/editar" element={<MaquinaFormPage />} />
          <Route element={<RutaAutenticada rol="ADMINISTRADOR" />}>
            <Route path="/equipo" element={<EquipoPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
