import { useId, useState } from 'react';
import { ChevronDown, Factory, Info, MessageSquare } from 'lucide-react';
import MaintenanceDisclosure from './MaintenanceDisclosure';
import { ReportReference } from './ReportElements';
import { reportDate, reportStates, reportTypes, reportUrgencies } from '../utils/operatorPresentation';
import './OperatorExperience.css';

export default function OperatorReportCard({ reporte:r, maquina }) {
  const [open,setOpen] = useState(false);
  const id = useId();
  return <article className={`operator-report-card ${open ? 'is-open' : ''}`}>
    <header><span className="operator-icon">{r.tipo==='MAQUINARIA' ? <Factory size={19}/> : <Info size={19}/>}</span><div><span className="operator-eyebrow">{reportTypes[r.tipo] || r.tipo}</span><h3>{r.asunto}</h3>{r.maquinaId && <p>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'Detalle de la máquina no disponible'}</p>}</div><span className={'operator-report-state operator-report-state--'+r.estado.toLowerCase()}>{reportStates[r.estado] || r.estado}</span></header>
    <div className="operator-report-meta"><span className={'operator-urgency--'+r.urgencia?.toLowerCase()}>Urgencia percibida: {reportUrgencies[r.urgencia] || 'No registrada'}</span><time dateTime={r.creadoAt}>{reportDate(r.creadoAt)}</time><button type="button" id={id+'-toggle'} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}>{open ? 'Cerrar detalles' : 'Ver detalles'}<ChevronDown size={15} className={open ? 'is-open' : ''}/></button></div>
    <MaintenanceDisclosure open={open} id={id} labelledBy={id+'-toggle'}><div className="operator-report-detail"><h4>Descripción de la novedad</h4><p className="operator-prose">{r.descripcion}</p>
      {r.observacion && <section className="operator-response"><h4><MessageSquare size={15}/>Respuesta del jefe</h4><p className="operator-prose">{r.observacion}</p></section>}
      <section className="operator-report-followup"><h4>Seguimiento del reporte</h4><ol>
        {r.creadoAt && <li><b>Reporte enviado</b><time dateTime={r.creadoAt}>{reportDate(r.creadoAt)}</time></li>}
        {r.revisadoAt && <li><b>{reportStates[r.estado] || 'Revisado por el jefe'}</b><time dateTime={r.revisadoAt}>{reportDate(r.revisadoAt)}</time></li>}
      </ol>{r.estado==='PENDIENTE' && <p>El reporte espera la revisión del jefe.</p>}{r.estado==='CONVERTIDO' && <p>Se generó una intervención de mantenimiento. Esta conversión no confirma que la máquina esté reparada.</p>}{r.estado==='INFORMATIVO' && <p>El jefe resolvió la novedad como informativa.</p>}</section>
      <details className="operator-additional"><summary>Datos adicionales</summary><dl><div><dt>Identificador del reporte</dt><dd><ReportReference value={r.id}/></dd></div>{r.revisorId && <div><dt>Referencia del revisor</dt><dd><ReportReference value={r.revisorId} label="Referencia del revisor"/></dd></div>}{r.mantenimientoId && <div><dt>Mantenimiento generado</dt><dd><ReportReference value={r.mantenimientoId} label="Referencia de mantenimiento"/></dd></div>}{r.maquinaId && <div><dt>Referencia del activo</dt><dd><ReportReference value={r.maquinaId} label="Referencia del activo"/></dd></div>}</dl></details>
    </div></MaintenanceDisclosure>
  </article>;
}
