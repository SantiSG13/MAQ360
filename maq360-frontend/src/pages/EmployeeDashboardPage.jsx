import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as motion from 'motion/react-m';
import { AlertTriangle, ArrowRight, CalendarDays, ClipboardCheck, Clock3, Cog, Factory, MapPin, ShieldAlert, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEmpresa } from '../context/EmpresaContext';
import { useMaquinas } from '../hooks/useMaquinas';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import './EmployeeDashboardPage.css';

const labels = { PENDIENTE: 'Pendiente', EN_PROGRESO: 'En progreso', BLOQUEADA: 'Bloqueada', EN_REVISION: 'En revisión', COMPLETADA: 'Aprobada', CANCELADA: 'Cancelada' };

export default function EmployeeDashboardPage() {
  const { usuario } = useAuth();
  const { empresaActual } = useEmpresa();
  const { maquinas, loading: maquinasLoading } = useMaquinas();
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [horario, setHorario] = useState(null);
  const [horarioCargando, setHorarioCargando] = useState(true);
  const esOperario = usuario?.rol === 'OPERARIO';
  const esTecnico = usuario?.rol === 'TECNICO';
  const nombre = usuario?.nombreCompleto?.trim().split(/\s+/)[0] || 'equipo';

  useEffect(() => {
    let activo = true;
    ordenTrabajoService.listar().then((data) => { if (activo) setOrdenes(data); })
      .catch((e) => { if (activo) setError(e.message || 'No se pudo consultar el trabajo asignado.'); })
      .finally(() => { if (activo) setLoading(false); });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    if (!esOperario) { setHorarioCargando(false); return undefined; }
    let activo = true;
    programacionOperadorService.obtenerMiHorario()
      .then((data) => { if (activo) setHorario(data); })
      .catch(() => { if (activo) setHorario(null); })
      .finally(() => { if (activo) setHorarioCargando(false); });
    return () => { activo = false; };
  }, [esOperario]);

  const pendientes = ordenes.filter((o) => ['PENDIENTE', 'EN_PROGRESO', 'BLOQUEADA', 'EN_REVISION'].includes(o.estado));
  const mantenimientos = ordenes.filter((orden) => orden.tipo === 'MANTENIMIENTO');
  const mantenimientosCargando = loading;
  const atrasadas = pendientes.filter((o) => o.fechaLimite && new Date(`${o.fechaLimite}T23:59:59`) < new Date()).length;
  const porMaquina = Object.fromEntries(maquinas.map((m) => [m.id, m]));
  const maquinaAsignada = horario?.maquinaId ? porMaquina[horario.maquinaId] : null;
  const mantenimientosPendientes = mantenimientos.filter((orden) => ['PENDIENTE', 'BLOQUEADA'].includes(orden.estado)).length;
  const mantenimientosProgramados = mantenimientos.filter((orden) => orden.estado === 'EN_REVISION').length;
  const mantenimientosEnCurso = mantenimientos.filter((orden) => orden.estado === 'EN_PROGRESO').length;
  const hoy = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  return <section className="employee-dashboard">
    <motion.header className="employee-hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="employee-hero__grid" aria-hidden="true" />
      <div className="employee-hero__copy"><span className="employee-eyebrow"><i /> {esOperario ? 'PANEL DE OPERACIÓN' : 'PANEL DE MANTENIMIENTO'} <b>/</b> {hoy}</span><h1>Hola, {nombre}.</h1><p>{empresaActual?.nombre || 'Tu empresa'} · {esOperario ? 'Aquí tienes tu turno y las novedades de planta.' : 'Organiza tus intervenciones y deja registro técnico.'}</p></div>
      <span className="employee-hero__badge">{esOperario ? <Cog size={19} /> : <Wrench size={19} />}{esOperario ? 'OPERARIO' : 'TÉCNICO'}</span>
    </motion.header>

    {esOperario && <section className="employee-schedule" aria-label="Mi horario de trabajo">
      <div className="employee-schedule__heading"><span><CalendarDays size={17}/></span><div><span className="employee-eyebrow">MI PROGRAMACIÓN</span><h2>Horario y máquina asignada</h2></div></div>
      {horarioCargando ? <p className="employee-schedule__empty">Consultando tu programación…</p> : horario ? <div className="employee-schedule__details"><article><small>TURNO</small><b>{horario.turno}</b></article><article><small>HORARIO</small><b><Clock3 size={14}/>{horario.horaInicio} – {horario.horaFin}</b></article><article><small>DÍAS LABORABLES</small><b>{horario.diasSemana}</b></article><article><small>MÁQUINA ASIGNADA</small><b><Factory size={14}/>{maquinaAsignada ? `${maquinaAsignada.codigoInterno} · ${maquinaAsignada.nombre}` : 'Sin máquina fija'}</b><em>{maquinaAsignada?.ubicacion || horario.area || ''}</em></article></div> : <div className="employee-schedule__empty"><CalendarDays size={17}/><span>Tu horario todavía no ha sido programado. Consulta con tu jefe.</span></div>}
      {horario?.observaciones && <p className="employee-schedule__note"><MapPin size={13}/>{horario.observaciones}</p>}
    </section>}

    {error && <p className="employee-alert"><AlertTriangle size={16} />{error}</p>}
    {esTecnico ? <div className="employee-stats employee-stats--technical">
      <article className="employee-stat--blocked"><span><AlertTriangle size={16} /> MANTENIMIENTOS PENDIENTES</span><strong>{mantenimientosCargando ? '—' : mantenimientosPendientes}</strong><small>Por iniciar o bloqueados</small></article>
      <article><span><CalendarDays size={16} /> INFORMES ENVIADOS</span><strong>{mantenimientosCargando ? '—' : mantenimientosProgramados}</strong><small>Pendientes de revisión del jefe</small></article>
      <article className="employee-stat--progress"><span><Wrench size={16} /> EN CURSO</span><strong>{mantenimientosCargando ? '—' : mantenimientosEnCurso}</strong><small>Con orden activa</small></article>
    </div> : <div className="employee-stats">
      <article><span><ClipboardCheck size={16} /> TAREAS ABIERTAS</span><strong>{loading ? '—' : pendientes.length}</strong><small>Asignadas a tu usuario</small></article>
      <article className="employee-stat--progress"><span><Clock3 size={16} /> EN PROGRESO</span><strong>{loading ? '—' : ordenes.filter((o) => o.estado === 'EN_PROGRESO').length}</strong><small>Intervenciones activas</small></article>
      <article className="employee-stat--blocked"><span><AlertTriangle size={16} /> BLOQUEADAS</span><strong>{loading ? '—' : ordenes.filter((o) => o.estado === 'BLOQUEADA').length}</strong><small>Requieren coordinación</small></article>
      <article className="employee-stat--late"><span><Clock3 size={16} /> VENCIDAS</span><strong>{loading ? '—' : atrasadas}</strong><small>Fecha límite superada</small></article>
    </div>}

    <div className="employee-main-grid">
      {esTecnico ? <section className="employee-work-panel employee-maintenance-summary"><header><div><span className="employee-eyebrow">MISIONES ASIGNADAS</span><h2>Mis mantenimientos</h2><p>Revisa la máquina, registra lo realizado y envía tu informe al jefe.</p></div><Link to="/mis-mantenimientos">Ver sección <ArrowRight size={14}/></Link></header>
        {mantenimientosCargando ? <div className="employee-empty">Cargando tus mantenimientos…</div> : !mantenimientos.length ? <div className="employee-empty"><Wrench size={22}/><b>No tienes revisiones asignadas</b><span>Las misiones que programe el jefe aparecerán aquí.</span></div> : <div className="employee-maintenance-preview">{mantenimientos.slice().sort((a,b) => (a.fechaLimite || '').localeCompare(b.fechaLimite || '')).slice(0,4).map((orden) => <article key={orden.id}><span className={`employee-maintenance-preview__dot ${orden.estado === 'EN_PROGRESO' ? 'is-active' : ''}`}/><div><small>{labels[orden.estado]} · {orden.fechaLimite || 'Sin fecha límite'}</small><b>{orden.titulo}</b><p>{porMaquina[orden.maquinaId]?.codigoInterno || 'Máquina'}</p></div><Link to="/mis-mantenimientos" aria-label={`Abrir mantenimiento ${orden.titulo}`}><ArrowRight size={15}/></Link></article>)}</div>}
      </section> : <section className="employee-work-panel"><header><div><span className="employee-eyebrow">TU JORNADA</span><h2>Trabajo prioritario</h2><p>Las tareas se ordenan por prioridad y fecha límite.</p></div><Link to="/tareas">Ver todas <ArrowRight size={14} /></Link></header>
        {loading ? <div className="employee-empty">Cargando tus tareas…</div> : !pendientes.length ? <div className="employee-empty"><ClipboardCheck size={22} /><b>No tienes tareas pendientes</b><span>Las nuevas asignaciones aparecerán en este panel.</span></div> : <div className="employee-task-list">{pendientes.slice(0, 5).map((orden, i) => <motion.article key={orden.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .06 }}><span className={`employee-task-dot employee-task-dot--${orden.prioridad.toLowerCase()}`} /><div className="employee-task-info"><div><span className={`employee-task-status employee-task-status--${orden.estado.toLowerCase()}`}>{labels[orden.estado]}</span><span className="employee-task-type">{orden.tipo.replaceAll('_', ' ')}</span></div><h3>{orden.titulo}</h3><p>{porMaquina[orden.maquinaId]?.codigoInterno || 'Trabajo general'} · {orden.fechaLimite || 'Sin fecha límite'}</p></div><Link to="/tareas" aria-label={`Abrir tarea ${orden.titulo}`}><ArrowRight size={16} /></Link></motion.article>)}</div>}
      </section>}
      <aside className="employee-quick-panel"><span className="employee-eyebrow">ACCESO RÁPIDO</span><h2>{esOperario ? '¿Detectaste algo?' : esTecnico ? 'Revisa tus misiones' : '¿Necesitas coordinación?'}</h2><p>{esOperario ? 'Reporta una falla o condición insegura. Tu jefe la recibirá para asignar seguimiento técnico.' : esTecnico ? 'Consulta las revisiones que tienes asignadas y envía el informe para que el jefe las apruebe.' : 'Si una intervención está detenida, documenta el bloqueo para que tu jefe pueda ayudarte.'}</p>{esOperario ? <Link className="employee-quick-action" to="/reportes-fallas"><ShieldAlert size={16} /> Reportar novedad <ArrowRight size={15} /></Link> : esTecnico ? <><Link className="employee-quick-action" to="/mis-mantenimientos"><Wrench size={16} /> Mis mantenimientos <ArrowRight size={15} /></Link><Link className="employee-quick-action" to="/reportes-fallas"><ShieldAlert size={16} /> Reportar falla <ArrowRight size={15} /></Link></> : <Link className="employee-quick-action" to="/tareas"><Wrench size={16} /> Abrir mis tareas <ArrowRight size={15} /></Link>}<div className="employee-safety-note"><ShieldAlert size={15} /><span>La seguridad es lo primero. Ante riesgo inmediato, detén la labor y sigue el protocolo de tu planta.</span></div></aside>
    </div>

    <section className="employee-assets"><header><div><span className="employee-eyebrow">REFERENCIA DE PLANTA</span><h2>Máquinas de tu empresa</h2></div><Link to="/maquinas">Consultar inventario <ArrowRight size={14} /></Link></header><div className="employee-assets__body">{maquinasLoading ? 'Sincronizando inventario…' : `${maquinas.length} activos disponibles para consulta. Puedes abrir la ficha y el pasaporte QR; las acciones administrativas están reservadas al jefe.`}</div></section>
  </section>;
}
