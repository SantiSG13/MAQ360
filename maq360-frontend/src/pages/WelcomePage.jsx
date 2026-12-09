import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as motion from 'motion/react-m';
import { Activity, AlertTriangle, ArrowRight, ArrowUpRight, CalendarClock, CheckCircle2, CircleAlert, ClipboardList, Clock3, Cog, Factory, MapPin, Plus, ShieldCheck, UsersRound, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEmpresa } from '../context/EmpresaContext';
import { useMaquinas } from '../hooks/useMaquinas';
import { reporteOperarioService } from '../services/reporteOperarioService';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { usuarioService } from '../services/usuarioService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import BrandLogo from '../components/BrandLogo';
import DashboardSchedule from '../components/DashboardSchedule';
import './WelcomePage.css';

const estadoLabel = { EN_ESPERA_MANTENIMIENTO: 'En espera de mantenimiento', OPERATIVA: 'Operativa', EN_MANTENIMIENTO: 'En mantenimiento', FUERA_DE_SERVICIO: 'Fuera de servicio' };
const estadoRank = { FUERA_DE_SERVICIO: 0, EN_MANTENIMIENTO: 1, EN_ESPERA_MANTENIMIENTO: 2, OPERATIVA: 3 };
const estadoOrden = { PENDIENTE: 'Pendiente', EN_PROGRESO: 'En progreso', BLOQUEADA: 'Bloqueada', EN_REVISION: 'Informe por revisar', COMPLETADA: 'Completada', CANCELADA: 'Cancelada' };
const activa = (estado) => !['COMPLETADA', 'CANCELADA'].includes(estado);
const entrada = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: .38, ease: [0.22, 1, 0.36, 1] } } };

function fechaLocalKey(fecha) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(fecha);
}

function WelcomePage() {
  const { usuario } = useAuth();
  const { empresaActual } = useEmpresa();
  const { maquinas, loading, error, recargar } = useMaquinas();
  const [fechaBase] = useState(() => new Date());
  const [equipo, setEquipo] = useState([]);
  const [programaciones, setProgramaciones] = useState([]);
  const [fallosResumen, setFallosResumen] = useState([]);
  const [resumenVersion, setResumenVersion] = useState(0);
  const [ordenesMantenimiento, setOrdenesMantenimiento] = useState([]);
  const [reportesPendientes, setReportesPendientes] = useState(null);
  const [cargandoResumen, setCargandoResumen] = useState(true);

  useEffect(() => {
    let activo = true;
    Promise.allSettled([usuarioService.listarEquipo(), programacionOperadorService.listar(), ordenTrabajoService.listar(), reporteOperarioService.listar()]).then(([equipoResult, programacionResult, ordenesResult, reportesResult]) => {
      if (!activo) return;
      setFallosResumen([equipoResult, programacionResult, ordenesResult, reportesResult].flatMap((result, index) => result.status === 'rejected' ? [['equipo', 'programación', 'mantenimientos', 'reportes'][index]] : []));
      if (equipoResult.status === 'fulfilled') setEquipo(equipoResult.value);
      if (programacionResult.status === 'fulfilled') setProgramaciones(programacionResult.value);
      if (ordenesResult.status === 'fulfilled') {
        setOrdenesMantenimiento(ordenesResult.value.filter((orden) => orden.tipo === 'MANTENIMIENTO'));
        if (reportesResult.status === 'fulfilled') {
          const anteriores = ordenesResult.value.filter((orden) => orden.tipo === 'REPORTE_FALLA' && activa(orden.estado)).length;
          setReportesPendientes(anteriores + reportesResult.value.filter((reporte) => reporte.estado === 'PENDIENTE').length);
        }
      }
    }).finally(() => { if (activo) setCargandoResumen(false); });
    return () => { activo = false; };
  }, [resumenVersion]);

  const total = maquinas.length;
  const operativas = maquinas.filter((maquina) => maquina.estadoOperativo === 'OPERATIVA').length;
  const mantenimiento = maquinas.filter((maquina) => maquina.estadoOperativo === 'EN_MANTENIMIENTO').length;
  const enEspera = maquinas.filter((maquina) => maquina.estadoOperativo === 'EN_ESPERA_MANTENIMIENTO').length;
  const detenidas = maquinas.filter((maquina) => maquina.estadoOperativo === 'FUERA_DE_SERVICIO').length;
  const disponibilidad = total ? Math.round((operativas / total) * 100) : 0;
  const nombre = usuario?.nombreCompleto?.trim().split(/\s+/)[0] || 'equipo';
  const fecha = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' }).format(fechaBase);
  const solicitudesPendientes = equipo.filter((persona) => !persona.activo && persona.rol !== 'ADMINISTRADOR').length;
  const mantenimientosAbiertos = ordenesMantenimiento.filter((orden) => activa(orden.estado));
  const operadoresProgramados = programaciones.filter((turno) => equipo.some((persona) => persona.id === turno.operadorId && persona.activo && persona.rol === 'OPERARIO')).length;
  const errorMantenimiento = fallosResumen.includes('mantenimientos');
  const errorProgramacion = fallosResumen.includes('equipo') || fallosResumen.includes('programación');
  const reintentarResumen = () => { setCargandoResumen(true); setFallosResumen([]); setResumenVersion((version) => version + 1); };
  const alertasActivas = detenidas + reportesPendientes;
  const prioritarias = [...maquinas].sort((a, b) => (estadoRank[a.estadoOperativo] ?? 3) - (estadoRank[b.estadoOperativo] ?? 3) || (b.criticidad === 'ALTA' ? 1 : 0) - (a.criticidad === 'ALTA' ? 1 : 0)).slice(0, 5);

  const actividadSemanal = useMemo(() => {
    const dias = Array.from({ length: 7 }, (_, indice) => {
      const date = new Date(`${fechaLocalKey(fechaBase)}T12:00:00-05:00`); date.setUTCDate(date.getUTCDate() - (6 - indice));
      return { key: fechaLocalKey(date), label: new Intl.DateTimeFormat('es-CO', { weekday: 'short', timeZone: 'America/Bogota' }).format(date).replace('.', ''), count: 0 };
    });
    const mapa = Object.fromEntries(dias.map((dia) => [dia.key, dia]));
    ordenesMantenimiento.forEach((orden) => {
      const key = orden.createdAt ? fechaLocalKey(new Date(orden.createdAt)) : '';
      if (mapa[key]) mapa[key].count += 1;
    });
    return dias;
  }, [ordenesMantenimiento, fechaBase]);
  const maxActividad = Math.max(1, ...actividadSemanal.map((dia) => dia.count));
  const recientes = mantenimientosAbiertos.slice().sort((a, b) => (a.fechaLimite || '9999').localeCompare(b.fechaLimite || '9999')).slice(0, 4);

  return <section className="ops-dashboard">
    <motion.header className="ops-heading" initial="hidden" animate="show" variants={entrada}>
      <div>
        <div className="ops-overline"><span className="ops-overline__dot"/> CENTRO DE CONTROL <i>/</i> {fecha}</div>
        <h1>Buen día, {nombre}<span className="ops-heading__period">.</span></h1>
        <p><Factory size={14}/>{empresaActual?.nombre || 'Tu planta'} <span className="ops-heading__divider">·</span> Resumen operativo de maquinaria y mantenimiento.</p>
      </div>
      <Link className="ops-action" to="/maquinas/nueva"><Plus size={16}/> Registrar máquina <ArrowRight size={15}/></Link>
    </motion.header>

    <motion.section className="ops-kpis" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: .06 } } }} aria-label="Indicadores principales">
      <motion.article className="ops-kpi" variants={entrada}><span className="ops-kpi__icon"><Cog size={17}/></span><div><small>MÁQUINAS REGISTRADAS</small><strong>{loading || error ? '—' : total.toString().padStart(2, '0')}</strong><span>Activos en inventario</span></div><Link to="/maquinas" aria-label="Ver maquinaria"><ArrowUpRight size={16}/></Link></motion.article>
      <motion.article className="ops-kpi ops-kpi--green" variants={entrada}><span className="ops-kpi__icon"><CheckCircle2 size={17}/></span><div><small>OPERATIVAS</small><strong>{loading || error ? '—' : operativas.toString().padStart(2, '0')}</strong><span>Disponibles para producción</span></div><span className="ops-kpi__trend">{loading || error || !total ? '—' : `${Math.round(operativas / total * 100)}%`}</span></motion.article>
      <motion.article className="ops-kpi ops-kpi--amber" variants={entrada}><span className="ops-kpi__icon"><Wrench size={17}/></span><div><small>MANTENIMIENTOS ABIERTOS</small><strong>{cargandoResumen || errorMantenimiento ? '—' : mantenimientosAbiertos.length.toString().padStart(2, '0')}</strong><span>Misiones por completar</span></div><Link to="/mantenimientos" aria-label="Ver mantenimientos"><ArrowUpRight size={16}/></Link></motion.article>
      <motion.article className="ops-kpi ops-kpi--red" variants={entrada}><span className="ops-kpi__icon"><CircleAlert size={17}/></span><div><small>ALERTAS ACTIVAS</small><strong>{loading || error || cargandoResumen || errorMantenimiento || fallosResumen.includes('reportes') || reportesPendientes === null ? '—' : alertasActivas.toString().padStart(2, '0')}</strong><span>Fallas y activos detenidos</span></div><Link to="/reportes-fallas" aria-label="Ver alertas"><ArrowUpRight size={16}/></Link></motion.article>
    </motion.section>

    {fallosResumen.length > 0 && <div className="ops-summary-error" role="alert"><AlertTriangle size={16} /><span>No se pudo cargar: {fallosResumen.join(', ')}. Los datos afectados no están disponibles.</span><button type="button" onClick={reintentarResumen}>Reintentar</button></div>}
    <DashboardSchedule equipo={equipo} programaciones={programaciones} maquinas={maquinas} loading={cargandoResumen} error={errorProgramacion} machineError={error} onRetry={reintentarResumen} />

    <div className="ops-analytics-grid">
      <motion.section className="ops-panel ops-chart-panel" initial="hidden" animate="show" variants={entrada}>
        <header className="ops-panel__header"><div><span className="ops-panel__eyebrow">ACTIVIDAD RECIENTE</span><h2>Misiones de mantenimiento</h2><p>Órdenes de mantenimiento creadas durante los últimos siete días.</p></div><Link to="/mantenimientos">Ver todas <ArrowRight size={14}/></Link></header>
        {errorMantenimiento ? <div className="ops-chart-empty" role="alert">Actividad no disponible. Reintenta la consulta.</div> : cargandoResumen ? <div className="ops-chart-empty">Cargando actividad de mantenimiento…</div> : actividadSemanal.every((dia) => !dia.count) ? <div className="ops-chart-empty"><CalendarClock size={22}/><b>Aún no hay misiones recientes</b><span>Cuando se programe una revisión, su actividad aparecerá aquí.</span></div> : <div className="ops-chart" role="img" aria-label="Órdenes de mantenimiento creadas por día durante los últimos siete días">{actividadSemanal.map((dia) => <div className="ops-chart__column" key={dia.key} title={`${dia.count} ${dia.count === 1 ? 'misión' : 'misiones'} · ${dia.key}`}><div className="ops-chart__bar-wrap"><motion.i className={dia.count ? 'has-value' : ''} initial={{ height: 0 }} animate={{ height: `${dia.count ? Math.max(10, dia.count / maxActividad * 100) : 3}%` }} transition={{ duration: .55, delay: .08 }}><b>{dia.count || ''}</b></motion.i></div><small>{dia.label}</small></div>)}</div>}
        <footer className="ops-chart__footer"><span><i/> Órdenes creadas</span><b>{cargandoResumen || errorMantenimiento ? '—' : `${actividadSemanal.reduce((sum, dia) => sum + dia.count, 0)} en siete días`}</b></footer>
      </motion.section>

      <motion.aside className="ops-panel ops-availability" initial="hidden" animate="show" variants={entrada}>
        <header className="ops-panel__header"><div><span className="ops-panel__eyebrow">DISPONIBILIDAD DE PLANTA</span><h2>Estado de la flota</h2></div><span className="ops-availability__badge"><Activity size={13}/> ACTUAL</span></header>
        <div className="ops-availability__main"><div className="ops-ring" style={{ '--ring-progress': `${loading || error ? 0 : disponibilidad}%` }}><div><strong>{loading || error ? '—' : `${disponibilidad}%`}</strong><small>operativa</small></div></div><div className="ops-availability__summary"><b>{loading || error ? '—' : `${operativas} de ${total}`}</b><span>máquinas disponibles</span><small>{error ? 'Inventario no disponible. Reintenta la consulta.' : total ? 'Disponibilidad según estado operativo registrado.' : 'Agrega máquinas para calcular la disponibilidad.'}</small></div></div>
        <div className="ops-state-list"><div><span><i className="is-operational"/>Operativas</span><b>{loading || error ? '—' : operativas}</b></div><div><span><i className="is-waiting"/>En espera</span><b>{loading || error ? '—' : enEspera}</b></div><div><span><i className="is-maintenance"/>En mantenimiento</span><b>{loading || error ? '—' : mantenimiento}</b></div><div><span><i className="is-stopped"/>Fuera de servicio</span><b>{loading || error ? '—' : detenidas}</b></div></div>
      </motion.aside>
    </div>

    <div className="ops-work-grid">
      <motion.section className="ops-panel ops-machine-panel" initial="hidden" animate="show" variants={entrada}>
        <header className="ops-panel__header"><div><span className="ops-panel__eyebrow">INVENTARIO INDUSTRIAL</span><h2>Máquinas prioritarias</h2><p>Activos que requieren atención según su condición actual.</p></div><Link to="/maquinas">Inventario completo <ArrowRight size={14}/></Link></header>
        {error ? <div className="ops-message ops-message--error"><AlertTriangle size={17}/><span>{error}</span><button type="button" onClick={recargar}>Reintentar</button></div> : loading ? <div className="ops-list-empty">Consultando inventario…</div> : !prioritarias.length ? <div className="ops-list-empty"><Factory size={22}/><b>El inventario está listo para empezar</b><span>Registra una máquina para monitorear su estado desde este panel.</span><Link to="/maquinas/nueva">Registrar máquina <ArrowRight size={14}/></Link></div> : <div className="ops-machine-list">{prioritarias.map((maquina, index) => <motion.article className="ops-machine" key={maquina.id} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .06 * index }}><span className={`ops-machine__signal ops-machine__signal--${maquina.estadoOperativo?.toLowerCase()}`}/><div className="ops-machine__main"><Link to={`/maquinas/${maquina.id}`} className="ops-machine__name">{maquina.nombre}</Link><span>{maquina.codigoInterno} <i>·</i> {maquina.marca} {maquina.modelo}</span></div><div className="ops-machine__location"><MapPin size={13}/>{maquina.ubicacion}</div><span className={`ops-machine__status ops-machine__status--${maquina.estadoOperativo?.toLowerCase()}`}>{estadoLabel[maquina.estadoOperativo] || maquina.estadoOperativo}</span><ArrowRight size={15} className="ops-machine__arrow"/></motion.article>)}</div>}
      </motion.section>

      <motion.section className="ops-panel ops-maintenance-panel" initial="hidden" animate="show" variants={entrada}>
        <header className="ops-panel__header"><div><span className="ops-panel__eyebrow">SEGUIMIENTO TÉCNICO</span><h2>Mantenimientos abiertos</h2><p>Misiones que necesitan seguimiento.</p></div><Link to="/mantenimientos" aria-label="Ver mantenimientos">Ver <ArrowRight size={14}/></Link></header>
        {errorMantenimiento ? <div className="ops-list-empty" role="alert">Mantenimientos no disponibles.</div> : cargandoResumen ? <div className="ops-list-empty">Cargando misiones…</div> : !recientes.length ? <div className="ops-list-empty"><ShieldCheck size={22}/><b>Todo al día</b><span>No hay misiones de mantenimiento abiertas.</span></div> : <div className="ops-maintenance-list">{recientes.map((orden) => { const tecnico = equipo.find((persona) => persona.id === orden.asignadoAId); const maquina = maquinas.find((asset) => asset.id === orden.maquinaId); return <article key={orden.id}><span className={`ops-maintenance-dot ops-maintenance-dot--${orden.estado.toLowerCase()}`}><Wrench size={13}/></span><div className="ops-maintenance-main"><b>{orden.titulo}</b><span>{maquina?.codigoInterno || 'Máquina'} · {tecnico?.nombreCompleto || 'Técnico asignado'}</span><small><Clock3 size={12}/> Límite {orden.fechaLimite || 'Sin fecha'}</small></div><span className={`ops-maintenance-status ops-maintenance-status--${orden.estado.toLowerCase()}`}>{estadoOrden[orden.estado] || orden.estado}</span></article>; })}</div>}
      </motion.section>
    </div>

    <nav className="ops-shortcuts" aria-label="Accesos rápidos"><Link to="/tareas"><ClipboardList size={16}/><span>Operadores</span><ArrowRight size={14}/></Link><Link to="/programacion"><CalendarClock size={16}/><span>Horarios de operadores <b>{cargandoResumen || errorProgramacion ? '—' : `${operadoresProgramados} asignados`}</b></span><ArrowRight size={14}/></Link><Link to="/equipo"><UsersRound size={16}/><span>Equipo <b>{fallosResumen.includes('equipo') ? 'No disponible' : cargandoResumen && !equipo.length ? 'Cargando' : `${solicitudesPendientes} pendientes`}</b></span><ArrowRight size={14}/></Link><Link to="/reportes-fallas"><AlertTriangle size={16}/><span>Reportes recibidos <b>{cargandoResumen || errorMantenimiento || fallosResumen.includes('reportes') || reportesPendientes === null ? '—' : `${reportesPendientes} por atender`}</b></span><ArrowRight size={14}/></Link></nav>
    <footer className="ops-footer"><span><BrandLogo variant="wordmark" className="ops-footer__brand" /><b>CONTROL INDUSTRIAL</b></span><span>PLANTA · {empresaActual?.nombre || 'EMPRESA'}</span></footer>
  </section>;
}

export default WelcomePage;
