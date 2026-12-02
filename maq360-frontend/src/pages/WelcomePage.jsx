import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import * as motion from 'motion/react-m';
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CircleAlert, Cog, MapPin, Plus, Radio, ShieldCheck, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEmpresa } from '../context/EmpresaContext';
import { useMaquinas } from '../hooks/useMaquinas';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { usuarioService } from '../services/usuarioService';
import { mantenimientoPreventivoService } from '../services/mantenimientoPreventivoService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import './WelcomePage.css';
import './WelcomePreventivos.css';

const estadoLabel = { OPERATIVA: 'En operación', EN_MANTENIMIENTO: 'En mantenimiento', FUERA_DE_SERVICIO: 'Fuera de servicio' };
const estadoRank = { FUERA_DE_SERVICIO: 0, EN_MANTENIMIENTO: 1, OPERATIVA: 2 };
const fechaLocalISO = () => { const date = new Date(); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const entrada = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } } };

function WelcomePage() {
  const { usuario } = useAuth();
  const { empresaActual } = useEmpresa();
  const { maquinas, loading, error, recargar } = useMaquinas();
  const total = maquinas.length;
  const operativas = maquinas.filter((maquina) => maquina.estadoOperativo === 'OPERATIVA').length;
  const mantenimiento = maquinas.filter((maquina) => maquina.estadoOperativo === 'EN_MANTENIMIENTO').length;
  const detenidas = maquinas.filter((maquina) => maquina.estadoOperativo === 'FUERA_DE_SERVICIO').length;
  const disponibilidad = total ? Math.round((operativas / total) * 100) : 0;
  const prioritarias = [...maquinas].sort((a, b) => (estadoRank[a.estadoOperativo] ?? 3) - (estadoRank[b.estadoOperativo] ?? 3) || (b.criticidad === 'ALTA' ? 1 : 0) - (a.criticidad === 'ALTA' ? 1 : 0)).slice(0, 4);
  const nombre = usuario?.nombreCompleto?.trim().split(/\s+/)[0] || 'equipo';
  const fecha = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const esJefe = usuario?.rol === 'ADMINISTRADOR';
  const [planesPreventivos, setPlanesPreventivos] = useState([]);
  const [solicitudesPendientes, setSolicitudesPendientes] = useState(0);
  const [operadoresProgramados, setOperadoresProgramados] = useState(0);
  const [reportesPendientes, setReportesPendientes] = useState(0);

  useEffect(() => {
    let activo = true;
    Promise.allSettled([usuarioService.listarEquipo(), mantenimientoPreventivoService.listar(), programacionOperadorService.listar(), ordenTrabajoService.listar()]).then(([equipoResult, preventivosResult, programacionResult, reportesResult]) => {
      if (!activo) return;
      if (equipoResult.status === 'fulfilled') setSolicitudesPendientes(equipoResult.value.filter((miembro) => !miembro.activo).length);
      if (preventivosResult.status === 'fulfilled') setPlanesPreventivos(preventivosResult.value);
      if (programacionResult.status === 'fulfilled') setOperadoresProgramados(programacionResult.value.length);
      if (reportesResult.status === 'fulfilled') setReportesPendientes(reportesResult.value.filter((orden) => orden.tipo === 'REPORTE_FALLA' && ['PENDIENTE', 'EN_PROGRESO', 'BLOQUEADA', 'EN_REVISION'].includes(orden.estado)).length);
    });
    return () => { activo = false; };
  }, []);

  return (
    <section className="ops-dashboard">
      <motion.header className="ops-heading" initial="hidden" animate="show" variants={entrada}>
        <div><div className="ops-overline"><span className="ops-overline__dot" /> CENTRO DE OPERACIONES <i>/</i> {fecha}</div><h1>Buen día, {nombre}<span className="ops-heading__period">.</span></h1><p>{empresaActual?.nombre || 'Tu planta'} <span>·</span> Una vista clara del estado de tus activos.</p></div>
        {esJefe ? <Link className="ops-action" to="/maquinas/nueva"><Plus size={17} /> Registrar equipo <ArrowRight size={15} /></Link> : <Link className="ops-action ops-action--quiet" to="/maquinas"><Cog size={17} /> Ver maquinaria <ArrowRight size={15} /></Link>}
      </motion.header>

      <div className="ops-management-strip">
        <Link to="/equipo" className="ops-management-card ops-management-card--team"><span className="ops-management-card__index">01 / EQUIPO</span><strong>{solicitudesPendientes.toString().padStart(2, '0')}</strong><span>Solicitudes de acceso <ArrowRight size={14} /></span></Link>
        <Link to="/preventivos" className="ops-management-card ops-management-card--preventive"><span className="ops-management-card__index">02 / PLANIFICACIÓN</span><strong>{planesPreventivos.filter((plan) => plan.activo && !plan.ordenActivaId && Math.ceil((new Date(`${plan.proximaFecha}T12:00:00`) - new Date(`${fechaLocalISO()}T12:00:00`)) / 86400000) <= 30).length.toString().padStart(2, '0')}</strong><span>Alertas preventivas <ArrowRight size={14} /></span></Link>
        <Link to="/programacion" className="ops-management-card ops-management-card--schedule"><span className="ops-management-card__index">03 / HORARIOS</span><strong>{operadoresProgramados.toString().padStart(2, '0')}</strong><span>Horarios de operadores <ArrowRight size={14} /></span></Link>
        <Link to="/mantenimientos" className="ops-management-card ops-management-card--maintenance"><span className="ops-management-card__index">04 / TÉCNICOS</span><strong>{planesPreventivos.filter((plan) => plan.activo).length.toString().padStart(2, '0')}</strong><span>Mantenimientos activos <ArrowRight size={14} /></span></Link>
        <Link to="/reportes-fallas" className="ops-management-card ops-management-card--reports"><span className="ops-management-card__index">05 / ALERTAS</span><strong>{reportesPendientes.toString().padStart(2, '0')}</strong><span>Reportes por atender <ArrowRight size={14} /></span></Link>
      </div>

      <motion.section className="ops-signal" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }} aria-label="Resumen de maquinaria">
        <motion.article className="ops-signal__primary" variants={entrada}>
          <div className="ops-signal__map" aria-hidden="true"><span /><span /><span /><span /><i /><i /><b /></div>
          <div className="ops-primary__top"><span><Activity size={15} /> SALUD DE FLOTA</span><span className="ops-live"><i /> EN VIVO</span></div>
          <div className="ops-primary__main"><div><span className="ops-primary__label">DISPONIBILIDAD ACTUAL</span><strong>{loading ? '—' : `${disponibilidad}%`}</strong><small>{total ? `${operativas} de ${total} equipos operativos` : 'Sin equipos registrados'}</small></div><motion.div className="ops-ring" style={{ '--ring-progress': `${disponibilidad}%` }} initial={{ opacity: 0, scale: 0.78, rotate: -35 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}><div><ShieldCheck size={20} /><span>FLOTA</span></div></motion.div></div>
          <div className="ops-primary__foot"><span><Radio size={14} /> Lectura de inventario</span><span>{loading ? 'Sincronizando…' : error ? 'No disponible' : 'Actualizado ahora'}</span></div>
        </motion.article>

        <motion.article className="ops-metric ops-metric--total" variants={entrada}><div className="ops-metric__top"><span>ACTIVOS TOTALES</span><span className="ops-metric__icon"><Cog size={16} /></span></div><motion.strong key={`total-${total}`} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}>{loading ? '—' : String(total).padStart(2, '0')}</motion.strong><div className="ops-metric__foot"><span>En el inventario</span><ArrowUpRight size={15} /></div><i className="ops-metric__line" /></motion.article>

        <motion.article className="ops-metric ops-metric--service" variants={entrada}><div className="ops-metric__top"><span>MANTENIMIENTO</span><span className="ops-metric__icon"><Wrench size={16} /></span></div><motion.strong key={`maintenance-${mantenimiento}`} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}>{loading ? '—' : String(mantenimiento).padStart(2, '0')}</motion.strong><div className="ops-metric__foot"><span>Requieren seguimiento</span>{mantenimiento ? <ArrowUpRight size={15} /> : <ShieldCheck size={15} />}</div><i className="ops-metric__line" /></motion.article>

        <motion.article className="ops-metric ops-metric--stopped" variants={entrada}><div className="ops-metric__top"><span>FUERA DE SERVICIO</span><span className="ops-metric__icon"><CircleAlert size={16} /></span></div><motion.strong key={`down-${detenidas}`} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}>{loading ? '—' : String(detenidas).padStart(2, '0')}</motion.strong><div className="ops-metric__foot"><span>Atención prioritaria</span>{detenidas ? <ArrowDownRight size={15} /> : <ShieldCheck size={15} />}</div><i className="ops-metric__line" /></motion.article>
      </motion.section>

      <div className="ops-content-grid">
        <motion.section className="ops-fleet" initial="hidden" animate="show" variants={entrada}>
          <header className="ops-section-head"><div><span className="ops-section-head__index">01 / ACTIVOS</span><h2>Panel de maquinaria</h2><p>Equipos ordenados por prioridad operativa.</p></div><Link to="/maquinas">Ver inventario <ArrowRight size={14} /></Link></header>
          {error ? <div className="ops-state ops-state--error"><span>{error}</span><button onClick={recargar}>Reintentar</button></div> : loading ? <div className="ops-state" role="status">Conectando con el inventario…</div> : total === 0 ? <div className="ops-empty"><span><Cog size={22} /></span><div><b>Tu inventario empieza aquí</b><p>Registra el primer equipo para ver su estado desde este panel.</p></div>{esJefe && <Link to="/maquinas/nueva">Agregar <ArrowRight size={14} /></Link>}</div> : <div className="ops-machine-list">{prioritarias.map((maquina, index) => <motion.div className="ops-machine" key={maquina.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + index * 0.07 }}><span className={`ops-machine__signal ops-machine__signal--${maquina.estadoOperativo?.toLowerCase()}`} /><div className="ops-machine__main"><Link to={`/maquinas/${maquina.id}`} className="ops-machine__name">{maquina.nombre}</Link><span>{maquina.codigoInterno} <i>·</i> {maquina.marca}</span></div><div className="ops-machine__location"><MapPin size={13} /> {maquina.ubicacion}</div><span className={`ops-machine__status ops-machine__status--${maquina.estadoOperativo?.toLowerCase()}`}>{estadoLabel[maquina.estadoOperativo] || maquina.estadoOperativo}</span><ArrowRight className="ops-machine__arrow" size={15} /></motion.div>)}</div>}
          {error && <span className="ops-fleet__hint">El resto del panel se mantiene disponible.</span>}
        </motion.section>

        <motion.aside className="ops-side-card" initial="hidden" animate="show" variants={entrada}>
          <span className="ops-section-head__index">02 / DISTRIBUCIÓN</span><h2>Estado de la flota</h2><p>Proporción de equipos según su estado actual.</p>
          <div className="ops-breakdown"><div className="ops-breakdown__bar"><motion.i className="is-operativa" initial={{ scaleX: 0 }} animate={{ scaleX: total ? operativas / total : 0 }} transition={{ duration: 0.8, delay: 0.25 }} /><motion.i className="is-mantenimiento" initial={{ scaleX: 0 }} animate={{ scaleX: total ? mantenimiento / total : 0 }} transition={{ duration: 0.8, delay: 0.35 }} /><motion.i className="is-detenida" initial={{ scaleX: 0 }} animate={{ scaleX: total ? detenidas / total : 0 }} transition={{ duration: 0.8, delay: 0.45 }} /></div><div className="ops-breakdown__rows"><div><span><i className="is-operativa" /> Operativas</span><b>{loading ? '—' : operativas}</b></div><div><span><i className="is-mantenimiento" /> En mantenimiento</span><b>{loading ? '—' : mantenimiento}</b></div><div><span><i className="is-detenida" /> Fuera de servicio</span><b>{loading ? '—' : detenidas}</b></div></div></div>
          <Link className="ops-side-card__link" to="/maquinas">Explorar activos <ArrowRight size={15} /></Link>
        </motion.aside>
      </div>
      <footer className="ops-footer"><span><i /> MAQ360 <b>CONTROL DE ACTIVOS</b></span><span>SESIÓN DE {usuario?.rol === 'ADMINISTRADOR' ? 'ADMINISTRACIÓN' : usuario?.rol === 'TECNICO' ? 'MANTENIMIENTO' : 'PLANTA'}</span></footer>
    </section>
  );
}

export default WelcomePage;
