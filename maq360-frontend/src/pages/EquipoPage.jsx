import { useCallback, useEffect, useState } from 'react';
import { Check, UsersRound } from 'lucide-react';
import { usuarioService } from '../services/usuarioService';
import './EquipoPage.css';

export default function EquipoPage() {
  const [equipo, setEquipo] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setError('');
    try { setEquipo(await usuarioService.listarEquipo()); }
    catch (e) { setError(e.message || 'No se pudo cargar el equipo.'); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const cambiarEstado = async (miembro) => {
    setError('');
    try {
      const actualizado = await usuarioService.cambiarEstado(miembro.id, !miembro.activo);
      setEquipo((actual) => actual.map((item) => item.id === actualizado.id ? actualizado : item));
    } catch (e) { setError(e.message || 'No se pudo actualizar la cuenta.'); }
  };

  const pendientes = equipo.filter((miembro) => !miembro.activo).length;
  return <section className="team-page">
    <header className="team-page__header"><span className="team-page__icon"><UsersRound size={22} /></span><div><span className="platform-eyebrow">Administración de empresa</span><h1>Equipo de trabajo</h1><p>Revisa y activa las solicitudes de operarios y técnicos de tu empresa.</p></div></header>
    {error && <p className="platform-error" role="alert">{error}</p>}
    <section className="platform-card team-page__card"><div className="team-page__section-heading"><div><h2>Personas registradas</h2><p>{pendientes ? `${pendientes} solicitud${pendientes === 1 ? '' : 'es'} pendiente${pendientes === 1 ? '' : 's'} de aprobación` : 'No hay solicitudes pendientes.'}</p></div><button className="platform-button platform-button--secondary platform-button--small" onClick={cargar}>Actualizar</button></div>
      {cargando ? <p role="status">Cargando equipo…</p> : equipo.length === 0 ? <p>Aún no hay personas en el equipo.</p> : <div className="platform-table-wrap"><table className="platform-table"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{equipo.map((miembro) => <tr key={miembro.id}><td>{miembro.nombreCompleto}</td><td>{miembro.email}</td><td>{miembro.rol === 'TECNICO' ? 'Técnico' : miembro.rol === 'OPERARIO' ? 'Operario' : 'Jefe'}</td><td><span className={miembro.activo ? 'team-status team-status--active' : 'team-status team-status--pending'}>{miembro.activo ? 'Activo' : 'Pendiente'}</span></td><td>{miembro.rol === 'ADMINISTRADOR' ? <span className="team-page__self">Cuenta de jefe</span> : <button className="platform-button platform-button--small" onClick={() => cambiarEstado(miembro)}>{miembro.activo ? 'Desactivar' : <><Check size={14} /> Aprobar</>}</button>}</td></tr>)}</tbody></table></div>}
    </section>
  </section>;
}
