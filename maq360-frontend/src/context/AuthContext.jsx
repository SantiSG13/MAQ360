/*
  AuthContext.jsx
  ===============
  Maneja el estado global de autenticación en MAQ360:
  - Token JWT guardado en localStorage.
  - Perfil del usuario autenticado (id, nombreCompleto, email, rol, empresaId).
  - Información de empresa asociada (nula para SUPER_ADMIN).
*/

import { createContext, useContext, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY } from '../services/apiClient';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [empresa, setEmpresa] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  useEffect(() => {
    let activo = true;

    const verificarSesion = async () => {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        if (activo) setCargandoSesion(false);
        return;
      }

      try {
        const data = await authService.me();
        if (activo) {
          setUsuario(data.usuario);
          setEmpresa(data.empresa);
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (activo) {
          setUsuario(null);
          setEmpresa(null);
        }
      } finally {
        if (activo) setCargandoSesion(false);
      }
    };

    verificarSesion();
    return () => {
      activo = false;
    };
  }, []);

  const iniciarSesion = async (email, password) => {
    const data = await authService.login(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setUsuario(data.usuario);
    setEmpresa(data.empresa);
    return data;
  };

  const registrarEmpresa = async (datos) => {
    const data = await authService.registrarEmpresa(datos);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setUsuario(data.usuario);
    setEmpresa(data.empresa);
    return data;
  };

  const cerrarSesion = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUsuario(null);
    setEmpresa(null);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        empresa,
        estaAutenticado: Boolean(usuario),
        cargandoSesion,
        iniciarSesion,
        registrarEmpresa,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}
