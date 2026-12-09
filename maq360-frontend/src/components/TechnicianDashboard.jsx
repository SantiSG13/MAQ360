import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarClock, CheckCheck, ClipboardCheck, Clock3, ShieldAlert, Wrench } from 'lucide-react';
import { countMaintenanceStates, formatMaintenanceDate, maintenanceIndicators } from '../utils/maintenanceSummary';
import './TechnicianDashboard.css';

const statusLabels = { PENDIENTE:'Pendiente', BLOQUEADA:'Bloqueada', EN_PROGRESO:'En progreso', EN_REVISION:'En revisión', COMPLETADA:'Aprobada', CANCELADA:'Cancelada' };
const priorityLabels = { BAJA:'Baja', MEDIA:'Media', ALTA:'Alta', URGENTE:'Urgente' };
const activeStates = ['PENDIENTE', 'BLOQUEADA', 'EN_PROGRESO'];
const icons = [Clock3, Wrench, ClipboardCheck, CheckCheck];
const rank = { URGENTE:0, ALTA:1, MEDIA:2, BAJA:3 };

export default function TechnicianDashboard({ usuario, ordenes, maquinas, loading, error }) {
  const [view, setView] = useState('active');
  const [now] = useState(() => new Date());
  const panelId = useId();
  const orders = ordenes.filter(order => order.tipo === 'MANTENIMIENTO' && order.asignadoAId === usuario.id);
  const counts = countMaintenanceStates(orders);
  const unavailable = loading || !!error;
  const machineById = new Map(maquinas.map(machine => [machine.id, machine]));
  const today = new Intl.DateTimeFormat('en-CA', { timeZone:'America/Bogota', year:'numeric', month:'2-digit', day:'2-digit' }).format(now);
  const active = orders.filter(order => activeStates.includes(order.estado)).sort((a,b) => (rank[a.prioridad] ?? 4) - (rank[b.prioridad] ?? 4) || (a.fechaLimite || '9999').localeCompare(b.fechaLimite || '9999'));
  const views = [ ['active','Activos',active], ['review','En revisión',orders.filter(order => order.estado === 'EN_REVISION')], ['done','Finalizados',orders.filter(order => order.estado === 'COMPLETADA')] ];
  const visible = views.find(([id]) => id === view)[2];
  const upcoming = orders.filter(order => !['COMPLETADA','CANCELADA'].includes(order.estado) && order.fechaLimite).sort((a,b) => a.fechaLimite.localeCompare(b.fechaLimite)).slice(0,4);
  const completed = counts.COMPLETADA || 0;
  const percentage = orders.length ? Math.round(completed / orders.length * 100) : null;
  const machineLabel = (order) => {
    const machine = machineById.get(order.maquinaId);
    return machine ? `${machine.codigoInterno} · ${machine.nombre}` : 'Información del activo no disponible';
  };

  return <section className="technician-dashboard">
    <header className="tech-heading"><div><p>{new Intl.DateTimeFormat('es-CO',{ weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'America/Bogota' }).format(now)}</p><h1>Hola, {usuario.nombreCompleto?.trim().split(/\s+/)[0] || 'técnico'}.</h1><span>Gestiona tus intervenciones y mantén tu trabajo al día.</span></div><span className="tech-role"><Wrench size={14}/>Técnico</span></header>
    <div className="tech-kpis" aria-label="Resumen de mis mantenimientos">{maintenanceIndicators.map(([state,label],index) => { const Icon = icons[index]; return <article key={state} className={'tech-state--'+state.toLowerCase()}><Icon size={17}/><strong>{unavailable ? '—' : String(counts[state] || 0).padStart(2,'0')}</strong><span>{label}</span></article>; })}</div>
    {error && <p className="tech-error" role="alert"><AlertTriangle size={17}/>{error} Los indicadores no están disponibles.</p>}
    <section className="tech-panel tech-activity"><header><div><h2>Mi actividad de mantenimiento</h2><p>Seguimiento de tus trabajos asignados</p></div><ClipboardCheck size={18}/></header>
      <div className="tech-filters" role="group" aria-label="Filtrar actividad">{views.map(([id,label,items])=><button key={id} type="button" aria-pressed={view===id} aria-controls={panelId} onClick={()=>setView(id)}>{label} <span>({unavailable ? '—' : items.length})</span></button>)}</div>
      <div id={panelId} aria-live="polite">
        {loading ? <div className="tech-empty" role="status">Consultando tus mantenimientos…</div> : error ? <div className="tech-empty">No se pudo cargar la actividad. Puedes volver a consultar en Mis mantenimientos.</div> : !visible.length ? <div className="tech-empty"><span className="tech-empty__icon"><ClipboardCheck size={24}/></span><b>{!orders.length ? 'Sin mantenimientos asignados' : view==='active' ? 'Estás al día' : 'Sin registros en esta vista'}</b><p>{!orders.length ? 'Las intervenciones que te asigne el jefe aparecerán aquí.' : view==='active' ? 'No tienes mantenimientos activos pendientes de atención.' : 'No hay mantenimientos con este estado.'}</p></div> : <div className="tech-order-list">{visible.slice(0,4).map(order=><article key={order.id}><span className={'tech-order-marker tech-state--'+order.estado.toLowerCase()}><Wrench size={16}/></span><div><h3>{order.mantenimientoAnteriorId ? order.titulo.replace(/^continuaci[oó]n\s*[·:–—-]\s*/i,'') || order.titulo : order.titulo}</h3>{order.mantenimientoAnteriorId && <span className="tech-continuation">Continuación</span>}<p>{machineLabel(order)}</p><div className="tech-order-meta"><span className={'tech-state--'+order.estado.toLowerCase()}>{statusLabels[order.estado] || order.estado}</span><span className={'tech-priority--'+order.prioridad?.toLowerCase()}>Prioridad {priorityLabels[order.prioridad] || 'no disponible'}</span><span><CalendarClock size={12}/>{formatMaintenanceDate(order.fechaLimite)}</span></div></div><Link to="/mis-mantenimientos" aria-label={`Abrir mantenimiento ${order.titulo}`}><ArrowRight size={17}/></Link></article>)}</div>}
      </div>
      <footer><span>{unavailable ? 'Datos no disponibles' : `${orders.length} mantenimientos asignados`}{visible.length>4 && !unavailable ? ` · mostrando 4 de ${visible.length} en esta vista` : ''}</span><Link to="/mis-mantenimientos">Ver todos los mantenimientos <ArrowRight size={14}/></Link></footer>
    </section>
    <div className="tech-summary-grid">
      <section className="tech-panel"><h2>Resumen de trabajos</h2>{unavailable ? <div className="tech-empty">{loading ? 'Cargando resumen…' : 'Resumen no disponible'}</div> : <>
        <div className="tech-gauge"><svg viewBox="0 0 220 125" aria-hidden="true"><path d="M15 110 A95 95 0 0 1 205 110" pathLength="100"/><path className="tech-gauge__value" d="M15 110 A95 95 0 0 1 205 110" pathLength="100" strokeDasharray={`${percentage || 0} 100`}/></svg><div><strong>{percentage===null ? '—' : `${percentage}%`}</strong><span>Órdenes finalizadas</span></div></div>
        <p className="tech-gauge-caption">{orders.length ? `${completed} de ${orders.length} asignadas` : 'Sin órdenes para calcular la proporción'}</p>
        <dl className="tech-state-list">{[...maintenanceIndicators,['BLOQUEADA','Bloqueadas'],['CANCELADA','Canceladas']].map(([state,label])=><div key={state}><dt><i className={'tech-dot tech-state--'+state.toLowerCase()}/>{label}</dt><dd>{counts[state] || 0}</dd></div>)}</dl>
      </>}</section>
      <section className="tech-panel"><h2>Próximos vencimientos</h2>{unavailable ? <div className="tech-empty">{loading ? 'Consultando fechas…' : 'Vencimientos no disponibles'}</div> : !upcoming.length ? <div className="tech-empty"><CalendarClock size={27}/><b>Sin vencimientos activos</b><p>No hay intervenciones abiertas con fecha límite registrada.</p></div> : <div className="tech-deadlines">{upcoming.map(order=><Link to="/mis-mantenimientos" key={order.id}><CalendarClock size={18}/><div><b>{order.titulo}</b><small>{machineLabel(order)}</small><span className={order.fechaLimite<today ? 'tech-overdue' : ''}>{order.fechaLimite<today ? 'Vencido · ' : order.fechaLimite===today ? 'Hoy · ' : ''}{formatMaintenanceDate(order.fechaLimite)}</span></div><ArrowRight size={14}/></Link>)}</div>}</section>
    </div>
    <p className="tech-safety"><ShieldAlert size={16}/><span>La seguridad es lo primero. Ante riesgo inmediato, detén la labor y sigue el protocolo de tu planta.</span></p>
  </section>;
}
