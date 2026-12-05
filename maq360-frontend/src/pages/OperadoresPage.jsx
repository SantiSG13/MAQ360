import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CalendarClock, CheckCircle2, RefreshCw, Search, UserRound, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usuarioService } from '../services/usuarioService';
import './OperadoresPage.css';

export default function OperadoresPage() {
  const [operadores, setOperadores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('TODOS');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const equipo = await usuarioService.listarEquipo();
      setOperadores(equipo.filter((persona) => persona.rol === 'OPERARIO'));
    } catch (e) {
      setError(e.message || 'No se pudo cargar el directorio de operadores.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const visibles = useMemo(() => operadores.filter((operador) => {
    const texto = `${operador.nombreCompleto} ${operador.email}`.toLocaleLowerCase();
    const coincideTexto = !busqueda.trim() || texto.includes(busqueda.trim().toLocaleLowerCase());
    const coincideEstado = filtro === 'TODOS'
      || (filtro === 'ACTIVOS' && operador.activo)
      || (filtro === 'PENDIENTES' && !operador.activo);
    return coincideTexto && coincideEstado;
  }), [operadores, busqueda, filtro]);

  const activos = operadores.filter((operador) => operador.activo).length;
  const pendientes = operadores.length - activos;
  const fechaRegistro = (fecha) => fecha
    ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(new Date(fecha))
    : '—';

  return <section className="operators-page">
    <header className="operators-header">
      <div>
        <span className="operators-eyebrow">PERSONAL DE OPERACIÓN</span>
        <h1>Operadores</h1>
        <p>Directorio de operarios de la empresa y estado de sus cuentas.</p>
      </div>
      <button type="button" className="operators-refresh" onClick={cargar} disabled={cargando}>
        <RefreshCw size={15}/> Actualizar
      </button>
    </header>

    <div className="operators-purpose-grid">
      <article><span><UserRound size={17}/></span><div><b>Gestión del personal</b><p>Consulta quiénes forman parte del equipo de operación.</p></div></article>
      <article><span className="operators-purpose-icon--schedule"><CalendarClock size={17}/></span><div><b>Programación en otra sección</b><p>Los turnos y máquinas se asignan desde Horarios de operadores.</p></div><Link to="/programacion">Ir a horarios <span aria-hidden="true">→</span></Link></article>
    </div>

    {error && <p className="operators-message operators-message--error" role="alert"><AlertTriangle size={16}/>{error}</p>}

    <div className="operators-stats">
      <article><span className="operators-stat-icon"><UsersRound size={18}/></span><div><b>{operadores.length}</b><span>Operadores registrados</span></div></article>
      <article><span className="operators-stat-icon operators-stat-icon--green"><Activity size={18}/></span><div><b>{activos}</b><span>Cuentas activas</span></div></article>
      <article><span className="operators-stat-icon operators-stat-icon--amber"><AlertTriangle size={18}/></span><div><b>{pendientes}</b><span>Pendientes de aprobación</span></div></article>
    </div>

    <div className="operators-toolbar">
      <label className="operators-search"><Search size={16}/><input aria-label="Buscar operador" placeholder="Buscar por nombre o correo" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}/></label>
      <select className="operators-filter" aria-label="Filtrar por estado" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
        <option value="TODOS">Todos los estados</option><option value="ACTIVOS">Activos</option><option value="PENDIENTES">Pendientes</option>
      </select>
    </div>

    <section className="operators-roster">
      <header><div><h2>Directorio de operarios</h2><p>Las cuentas nuevas y solicitudes de acceso se administran en Equipo de trabajo.</p></div><Link to="/equipo">Gestionar equipo <span aria-hidden="true">→</span></Link></header>
      {cargando ? <div className="operators-empty">Cargando operadores…</div> : visibles.length === 0 ? <div className="operators-empty"><UsersRound size={25}/><b>{operadores.length ? 'No hay coincidencias' : 'Aún no hay operadores registrados'}</b><span>{operadores.length ? 'Ajusta la búsqueda o el filtro de estado.' : 'Cuando se apruebe o registre un operario en Equipo, aparecerá aquí.'}</span>{!operadores.length && <Link to="/equipo">Ir a Equipo de trabajo</Link>}</div> : <div className="operators-table-wrap"><table className="operators-table"><thead><tr><th>Operador</th><th>Correo</th><th>Cuenta</th><th>Fecha de registro</th></tr></thead><tbody>{visibles.map((persona) => <tr key={persona.id}><td><div className="operators-person"><span className="operators-avatar">{persona.nombreCompleto.split(/\s+/).slice(0, 2).map((n) => n[0]).join('').toUpperCase()}</span><span><b>{persona.nombreCompleto}</b><small>Operario</small></span></div></td><td>{persona.email}</td><td><span className={`operators-status ${persona.activo ? 'operators-status--active' : 'operators-status--inactive'}`}><i/>{persona.activo ? <><CheckCircle2 size={13}/> Activa</> : 'Pendiente'}</span></td><td>{fechaRegistro(persona.createdAt)}</td></tr>)}</tbody></table></div>}
    </section>
  </section>;
}
