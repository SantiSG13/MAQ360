import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminEmpresaService } from '../services/adminEmpresaService';
import { apiRequest } from '../services/apiClient';
import './PlatformAdmin.css';

export default function SuperAdminPage() {
  const { usuario, cerrarSesion } = useAuth();
  const [empresas, setEmpresas] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [auditoria, setAuditoria] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cargar = async () => {
    setError('');
    try {
      const [empresasData, usuariosResponse, estadisticasResponse, auditoriaResponse] = await Promise.all([
        adminEmpresaService.listarTodas(),
        apiRequest('/admin/usuarios'),
        apiRequest('/admin/estadisticas'),
        apiRequest('/admin/auditoria'),
      ]);
      setEmpresas(empresasData);
      setUsuarios(usuariosResponse.data);
      setEstadisticas(estadisticasResponse.data);
      setAuditoria(auditoriaResponse.data);
    } catch (e) {
      setError(e.message || 'No se pudieron consultar las empresas.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const cambiarEstado = async (empresa) => {
    try {
      const actualizada = await adminEmpresaService.cambiarEstado(empresa.id, !empresa.activa);
      setEmpresas((items) => items.map((item) => item.id === actualizada.id ? actualizada : item));
    } catch (e) {
      setError(e.message || 'No se pudo cambiar el estado de la empresa.');
    }
  };

  const cambiarEstadoUsuario = async (usuario) => {
    try {
      const response = await apiRequest(`/admin/usuarios/${usuario.id}/estado`, {
        method: 'PATCH', body: { activo: !usuario.activo },
      });
      setUsuarios((items) => items.map((item) => item.id === usuario.id ? response.data : item));
    } catch (e) {
      setError(e.message || 'No se pudo cambiar el estado de la cuenta.');
    }
  };

  return (
    <main className="platform-page">
      <header className="platform-header">
        <div><span className="platform-eyebrow">MAQ360 · Operación de plataforma</span><h1>Administración global</h1><p>Sesión: {usuario?.nombreCompleto}</p></div>
        <button className="platform-button platform-button--secondary" onClick={cerrarSesion}>Cerrar sesión</button>
      </header>
      <section className="platform-card">
        <h2>Indicadores globales</h2>
        {estadisticas && <p>{estadisticas.empresas} empresas · {estadisticas.usuarios} cuentas</p>}
      </section>
      <section className="platform-card">
        <h2>Empresas registradas</h2>
        {error && <p className="platform-error" role="alert">{error}</p>}
        {cargando ? <p role="status">Cargando empresas…</p> : empresas.length === 0 ? <p>No hay empresas registradas.</p> : (
          <div className="platform-table-wrap"><table className="platform-table"><thead><tr><th>Empresa</th><th>NIT</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
            {empresas.map((empresa) => <tr key={empresa.id}><td>{empresa.nombre}</td><td>{empresa.nit}</td><td>{empresa.activa ? 'Activa' : 'Suspendida'}</td><td><button className="platform-button platform-button--small" onClick={() => cambiarEstado(empresa)}>{empresa.activa ? 'Suspender' : 'Activar'}</button></td></tr>)}
          </tbody></table></div>
        )}
      </section>
      <section className="platform-card">
        <h2>Cuentas de la plataforma</h2>
        {usuarios.length > 0 && <div className="platform-table-wrap"><table className="platform-table"><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
          {usuarios.map((item) => <tr key={item.id}><td>{item.nombreCompleto}</td><td>{item.email}</td><td>{item.rol}</td><td>{item.activo ? 'Activa' : 'Suspendida'}</td><td><button disabled={item.id === usuario?.id} className="platform-button platform-button--small" onClick={() => cambiarEstadoUsuario(item)}>{item.activo ? 'Suspender' : 'Activar'}</button></td></tr>)}
        </tbody></table></div>}
      </section>
      <section className="platform-card">
        <h2>Auditoría reciente</h2>
        {auditoria.length === 0 ? <p>Sin acciones registradas.</p> : <div className="platform-table-wrap"><table className="platform-table"><thead><tr><th>Fecha</th><th>Actor</th><th>Acción</th><th>Recurso</th></tr></thead><tbody>
          {auditoria.map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString()}</td><td>{item.actorId}</td><td>{item.accion}</td><td>{item.recurso}</td></tr>)}
        </tbody></table></div>}
      </section>
    </main>
  );
}
