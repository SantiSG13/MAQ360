import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarDays, Clock3, Cog, Factory, MapPin, MessageSquare, ShieldAlert } from 'lucide-react';
import { reporteOperarioService } from '../services/reporteOperarioService';
import { maquinaService } from '../services/maquinaService';
import { reportDate, reportStates, reportUrgencies, scheduledDays, weekDays } from '../utils/operatorPresentation';
import './OperatorExperience.css';

const machineStates = { OPERATIVA:'Operativa', EN_ESPERA_MANTENIMIENTO:'En espera de mantenimiento', EN_MANTENIMIENTO:'En mantenimiento', FUERA_DE_SERVICIO:'Fuera de servicio' };

export default function OperatorDashboard({ usuario, horario, horarioCargando, horarioError, maquinas, maquinasCargando = false }) {
  const [now] = useState(()=>new Date());
  const [reports,setReports] = useState([]);
  const [reportLoading,setReportLoading] = useState(true);
  const [reportError,setReportError] = useState('');
  const [reportMachines,setReportMachines] = useState([]);
  useEffect(()=>{
    let active = true;
    reporteOperarioService.listar().then(data=>{if(active)setReports(data);})
      .catch(error=>{if(active)setReportError(error.message || 'No se pudieron consultar tus reportes.');})
      .finally(()=>{if(active)setReportLoading(false);});
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{
    let active=true;
    const known=new Set(maquinas.map(machine=>machine.id));
    maquinaService.consultarRelacionadas(reports.map(report=>report.maquinaId).filter(id=>id && !known.has(id))).then(data=>{if(active)setReportMachines(data);});
    return ()=>{active=false;};
  },[reports,maquinas]);
  const ownReports = reports.filter(report=>report.autorId===usuario.id);
  const recent=ownReports.slice().sort((a,b)=>(b.creadoAt || '').localeCompare(a.creadoAt || '')).slice(0,4);
  const byMachine=new Map([...reportMachines,...maquinas].map(machine=>[machine.id,machine]));
  const assigned=maquinas.find(machine=>machine.id===horario?.maquinaId);
  const days=scheduledDays(horario?.diasSemana || '');
  const todayName=new Intl.DateTimeFormat('es-CO',{weekday:'long',timeZone:'America/Bogota'}).format(now);
  const today=weekDays.findIndex(day=>day.toLocaleLowerCase('es')===todayName.toLocaleLowerCase('es'));
  const overnight=horario?.horaInicio && horario?.horaFin && horario.horaFin<horario.horaInicio;
  const hour=value=>value ? value.slice(0,5) : 'No registrada';

  return <section className="operator-dashboard">
    <header className="operator-heading"><div><p>{new Intl.DateTimeFormat('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'America/Bogota'}).format(now)}</p><h1>Hola, {usuario.nombreCompleto?.trim().split(/\s+/)[0] || 'operario'}.</h1><span>Tu programación, tu equipo y la comunicación con planta.</span></div><span className="operator-role"><Cog size={15}/>Operario</span></header>
    <div className="operator-work-grid">
      <section className="operator-panel"><h2><CalendarDays size={18}/>Mi programación laboral</h2>
        {horarioCargando ? <p className="operator-empty" role="status">Consultando tu programación…</p> : horarioError ? <p className="operator-error" role="alert">{horarioError}</p> : !horario ? <div className="operator-empty"><CalendarDays size={25}/><b>Aún no tienes programación</b><span>Consulta con tu jefe de planta.</span></div> : <>
          <div className="operator-shift"><span><small>Turno asignado</small><b>{horario.turno}</b></span><span><small>Hora de inicio</small><b><Clock3 size={15}/>{hour(horario.horaInicio)}</b></span><span><small>Hora de finalización</small><b>{hour(horario.horaFin)}</b>{overnight && <em>Día siguiente</em>}</span></div>
          <p className="operator-days-label">{horario.diasSemana || 'Días laborables no registrados'}</p>
          {days.size>0 ? <ul className="operator-week" aria-label="Días programados de inicio de turno">{weekDays.map((day,index)=><li key={day} aria-current={index===today ? 'date' : undefined} className={`${days.has(index) ? 'is-scheduled' : ''} ${index===today ? 'is-today' : ''}`}><span>{day.slice(0,3)}</span><small>{index===today ? 'Hoy' : days.has(index) ? 'Turno' : '—'}</small><span className="report-sr-only">{day}: {days.has(index) ? 'programado' : 'sin turno programado'}</span></li>)}</ul> : <p className="operator-note">Consulta los días laborables en el texto de tu programación.</p>}
          <p className="operator-note">Días de inicio del turno según programación. No indica asistencia ni actividad en tiempo real.</p>
          {horario.observaciones && <p className="operator-prose operator-instructions">{horario.observaciones}</p>}
        </>}
      </section>
      <section className="operator-panel operator-machine"><h2><Factory size={18}/>Maquinaria asignada</h2>
        {horarioCargando || maquinasCargando ? <p className="operator-empty" role="status">Consultando asignación…</p> : horarioError ? <p className="operator-error">Asignación no disponible mientras no se pueda consultar tu horario.</p> : !horario?.maquinaId ? <div className="operator-empty"><Factory size={30}/><b>Sin máquina asignada</b><span>{horario ? 'Tu horario laboral se conserva.' : 'El jefe asignará el equipo junto a tu programación.'}</span></div> : !assigned ? <div className="operator-empty"><Factory size={30}/><b>Detalle del activo no disponible</b><span>Hay una asignación registrada; no se pudo obtener su ficha autorizada.</span><Link to={`/maquinas/${horario.maquinaId}`}>Consultar ficha técnica <ArrowRight size={14}/></Link></div> : <>
          <div className="operator-machine-identity"><span className="operator-machine-symbol"><Cog size={35}/></span><div><small>{assigned.codigoInterno}</small><h3>{assigned.nombre}</h3><p><MapPin size={14}/>{assigned.ubicacion || 'Ubicación no registrada'}</p></div></div>
          <span className={'operator-machine-state machine-state--'+assigned.estadoOperativo?.toLowerCase()}>{machineStates[assigned.estadoOperativo] || 'Estado no disponible'}</span><Link className="operator-asset-link" to={`/maquinas/${assigned.id}`}>Ver ficha técnica <ArrowRight size={15}/></Link>
        </>}
      </section>
    </div>
    <section className="operator-report-cta"><span className="operator-icon"><MessageSquare size={22}/></span><div><h2>¿Necesitas comunicar una novedad?</h2><p>Reporta un problema con tu equipo o envía una novedad informativa.</p></div><Link to="/reportes-fallas">Ir a Mis reportes <ArrowRight size={16}/></Link></section>
    <section className="operator-panel operator-recent"><header><h2><MessageSquare size={18}/>Reportes recientes</h2><Link to="/reportes-fallas">Ver todos <ArrowRight size={14}/></Link></header>
      {reportLoading ? <div className="operator-empty" role="status">Consultando tus reportes…</div> : reportError ? <p className="operator-error" role="alert"><AlertTriangle size={16}/>{reportError}</p> : !recent.length ? <div className="operator-empty"><MessageSquare size={25}/><b>Aún no has enviado reportes</b><span>Las novedades que comuniques aparecerán aquí.</span></div> : <div className="operator-recent-list">{recent.map(report=><article key={report.id}><span className="operator-icon"><MessageSquare size={17}/></span><div><h3>{report.asunto}</h3>{report.maquinaId && <p>{byMachine.has(report.maquinaId) ? `${byMachine.get(report.maquinaId).codigoInterno} · ${byMachine.get(report.maquinaId).nombre}` : 'Detalle del activo no disponible'}</p>}<small>{reportDate(report.creadoAt)}{report.urgencia ? ` · Urgencia percibida: ${reportUrgencies[report.urgencia] || report.urgencia}` : ''}</small></div><span className={'operator-report-state operator-report-state--'+report.estado.toLowerCase()}>{reportStates[report.estado] || report.estado}</span></article>)}</div>}
    </section>
    <footer className="operator-footer"><span><ShieldAlert size={15}/>Ante riesgo inmediato, detén la labor y sigue el protocolo de tu planta.</span><Link to="/tareas">Consultar otras asignaciones <ArrowRight size={13}/></Link></footer>
  </section>;
}
