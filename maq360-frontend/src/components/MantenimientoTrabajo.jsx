import { useRef, useState } from 'react';
import { Check, Save, Send, Wrench } from 'lucide-react';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import './MantenimientoTrabajo.css';
import ContinuacionMantenimiento from './ContinuacionMantenimiento';
import { ReportReference } from './ReportElements';

const fecha = (v) => v ? new Date(v).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'No registrado';
export default function MantenimientoTrabajo({ orden, esJefe, onUpdated, equipo = [], ordenes = [], maquina, accionesGestion, compacta = false }) {
  const s = orden.seguimiento;
  const [informe, setInforme] = useState(orden.informe || '');
  const [materiales, setMateriales] = useState(orden.materialesUsados || '');
  const [resultado, setResultado] = useState('');
  const [pendientes, setPendientes] = useState(s?.pendientes || '');
  const [comentario, setComentario] = useState('');
  const [version, setVersion] = useState(s?.version ?? 0);
  const [confirmacion, setConfirmacion] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const bloqueo = useRef(false);
  const editable = !esJefe && orden.estado === 'EN_PROGRESO';
  const [hoy] = useState(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));

  async function ejecutar(accion) {
    if (bloqueo.current) return;
    bloqueo.current = true; setOcupado(true); setError(''); setAviso('');
    try {
      const actualizada = await ordenTrabajoService.intervenir(orden.id, { accion, version, informe, materiales, resultado: resultado || null, pendientes, comentario });
      setVersion(actualizada.seguimiento.version); setConfirmacion(false);
      setAviso(accion === 'GUARDAR' ? 'Avances guardados. Puedes continuar editando.' : accion === 'ENVIAR' ? 'Informe enviado al jefe. La máquina continúa indisponible.' : accion === 'APROBAR' ? 'Informe aprobado. La máquina no se reactiva automáticamente.' : accion === 'DEVOLVER' ? 'Informe devuelto al técnico.' : 'Mantenimiento iniciado.');
      await onUpdated();
    } catch (e) { setError(e.message || 'No se pudo guardar. Tu borrador se conserva.'); }
    finally { bloqueo.current = false; setOcupado(false); }
  }

  const anterior = ordenes.find((item) => item.id === orden.mantenimientoAnteriorId);
  const continuaciones = ordenes.filter((item) => item.mantenimientoAnteriorId === orden.id);
  const estadoMaquina = { OPERATIVA: 'Operativa', EN_MANTENIMIENTO: 'En mantenimiento', EN_ESPERA_MANTENIMIENTO: 'En espera de mantenimiento', FUERA_DE_SERVICIO: 'Fuera de servicio' };

  return <section className="maintenance-workspace" aria-label={`Intervención ${orden.titulo}`}>
    {error && <p role="alert" className="work-message work-message--error">{error} Los textos escritos se conservan. Actualiza los datos antes de volver a intentar.</p>}
    {aviso && <p role="status" className="work-message work-message--success"><Check size={16}/>{aviso}</p>}
    {s && version !== s.version && <p role="alert" className="work-hint">Existe una versión más reciente. Copia tu borrador y vuelve a abrir esta vista antes de editar.</p>}
    {editable && s ? <section className="maintenance-section maintenance-editor">
      <div><h4>Informe técnico y materiales</h4><p>Registra el diagnóstico y los trabajos realizados. Guardar avances conserva el borrador sin enviarlo.</p></div>
      <div className="maintenance-report-grid">
        <label>Diagnóstico y trabajos realizados<textarea maxLength={4000} rows={5} value={informe} onChange={e=>setInforme(e.target.value)} disabled={ocupado}/></label>
        <label>Materiales utilizados<textarea maxLength={4000} rows={5} value={materiales} onChange={e=>setMateriales(e.target.value)} disabled={ocupado}/></label>
      </div>
      <div className="maintenance-buttons"><button type="button" className="work-action maintenance-button--draft" disabled={ocupado} onClick={()=>ejecutar('GUARDAR')}><Save size={15}/>{ocupado ? 'Procesando…' : 'Guardar avances'}</button><button type="button" className="work-action maintenance-button--send" disabled={ocupado || !informe.trim()} onClick={()=>setConfirmacion(true)}><Send size={15}/>Finalizar y enviar a revisión</button></div>
        {confirmacion && <fieldset className="maintenance-confirm"><legend>Confirmar envío al jefe</legend><p>El informe dejará de ser editable durante la revisión. La máquina no vuelve automáticamente a operación.</p><label>Resultado técnico<select value={resultado} onChange={e=>setResultado(e.target.value)} disabled={ocupado}><option value="">Selecciona un resultado</option><option value="COMPLETO">Mantenimiento completo</option><option value="INCOMPLETO">Mantenimiento incompleto</option></select></label><label>Actividades pendientes o impedimentos {resultado==='INCOMPLETO' && '(obligatorio, mínimo 10 caracteres)'}<textarea maxLength={4000} rows={3} value={pendientes} onChange={e=>setPendientes(e.target.value)} disabled={ocupado}/></label><div className="maintenance-buttons"><button type="button" className="work-action" disabled={ocupado} onClick={()=>setConfirmacion(false)}>Seguir editando</button><button type="button" className="work-action maintenance-button--send" disabled={ocupado || !resultado || resultado==='INCOMPLETO' && pendientes.trim().length<10} onClick={()=>ejecutar('ENVIAR')}>Confirmar envío</button></div></fieldset>}
    </section> : compacta && <section className="maintenance-section"><h4>Informe técnico y materiales</h4><div className="maintenance-report-grid">
      <div><h5>Diagnóstico y trabajos realizados</h5><p className="maintenance-prose">{orden.informe || 'Aún no se ha registrado un informe.'}</p></div>
      <div><h5>Materiales registrados</h5><p className="maintenance-prose">{orden.materialesUsados || 'Sin materiales registrados.'}</p></div>
    </div></section>}
    {!editable && s?.pendientes && <div className="maintenance-pending"><h5>Actividades pendientes</h5><p className="maintenance-prose">{s.pendientes}</p></div>}
    <section className="maintenance-section maintenance-decisions">
      <div className="maintenance-machine-heading"><h4>{!esJefe && !(s && ['PENDIENTE','BLOQUEADA'].includes(orden.estado) && (!orden.fechaInicio || orden.fechaInicio <= hoy)) ? 'Estado de maquinaria' : 'Estado de maquinaria y acciones'}</h4>{compacta && !(esJefe && orden.estado==='COMPLETADA' && maquina) && <span className={`maintenance-machine-status maintenance-machine-status--${maquina?.estadoOperativo?.toLowerCase() || 'unknown'}`}>{estadoMaquina[maquina?.estadoOperativo] || 'Estado no disponible'}</span>}</div>
      {!s ? <p className="work-hint" role="status">El ciclo ampliado está pendiente de integrar en el backend. No se habilitan acciones hasta completar la migración autorizada.</p> : <>
        {orden.fechaLimite && orden.fechaLimite < hoy && !['COMPLETADA','CANCELADA'].includes(orden.estado) && <p className="work-hint">Plazo vencido · la fecha límite se conserva.</p>}
        {orden.fechaInicio && orden.fechaInicio > hoy && <p className="work-hint">Este mantenimiento se puede iniciar desde {orden.fechaInicio}.</p>}
        {orden.estado==='COMPLETADA' && maquina?.estadoOperativo !== 'OPERATIVA' && <p className="work-hint">{s.resultado==='INCOMPLETO' ? 'Revisa las continuaciones y las intervenciones pendientes antes de decidir la reactivación.' : 'Informe aprobado. La reactivación se decide por separado y corresponde exclusivamente al jefe.'}</p>}
        {!esJefe && ['PENDIENTE','BLOQUEADA'].includes(orden.estado) && <button type="button" className="work-action" disabled={ocupado || !!orden.fechaInicio && orden.fechaInicio > hoy} onClick={() => ejecutar('INICIAR')}><Wrench size={15}/>{orden.estado === 'BLOQUEADA' ? 'Reanudar mantenimiento' : 'Iniciar mantenimiento'}</button>}
        {compacta && orden.comentarioRevision && orden.estado==='BLOQUEADA' && <p className="work-card__review-note"><b>Corrección solicitada:</b> {orden.comentarioRevision}</p>}
        {esJefe && orden.estado==='EN_REVISION' && <div className="maintenance-editor"><h5>Revisión del jefe</h5><p>Aprobar acepta el informe; no autoriza operar la máquina.</p><label>Observaciones del jefe<textarea maxLength={4000} rows={3} value={comentario} onChange={e=>setComentario(e.target.value)} disabled={ocupado}/></label><div className="maintenance-buttons"><button type="button" className="work-action maintenance-button--approve" disabled={ocupado} onClick={()=>ejecutar('APROBAR')}>Aprobar informe</button><button type="button" className="work-action maintenance-button--return" disabled={ocupado || !comentario.trim()} onClick={()=>ejecutar('DEVOLVER')}>Devolver al técnico</button></div></div>}
      </>}
      {accionesGestion}
      {s && <ContinuacionMantenimiento orden={orden} esJefe={esJefe} equipo={equipo} ordenes={ordenes} maquina={maquina} onUpdated={onUpdated} compacta={compacta}/>}
    </section>
    <details className="maintenance-history"><summary>Historial y datos adicionales</summary>
      <dl className="maintenance-dates">
        <div><dt>Identificador del mantenimiento</dt><dd><ReportReference value={orden.id}/></dd></div>
        <div><dt>Inicio programado</dt><dd>{orden.fechaInicio || 'No registrado'}</dd></div>
        <div><dt>Inicio real</dt><dd>{fecha(s?.inicioReal)}</dd></div>
        <div><dt>Enviado a revisión</dt><dd>{fecha(s?.enviadoAt)}</dd></div>
        <div><dt>Última revisión o aprobación</dt><dd>{fecha(s?.revisadoAt)}</dd></div>
        <div><dt>Versión del informe</dt><dd>{s?.version ?? 'No registrada'}</dd></div>
        {s?.revisorId && <div><dt>Revisado por</dt><dd>{equipo.find(persona=>persona.id===s.revisorId)?.nombreCompleto || s.revisorId}</dd></div>}
      </dl>
      {s?.historialRevision && <div><h5>Historial de revisión</h5><p className="maintenance-prose">{s.historialRevision}</p></div>}
      {orden.comentarioRevision && <div><h5>Última observación del jefe</h5><p className="maintenance-prose">{orden.comentarioRevision}</p></div>}
      {orden.mantenimientoAnteriorId && <div className="maintenance-trace"><h5>Intervención anterior</h5>{anterior && <p>{anterior.titulo}</p>}<ReportReference value={orden.mantenimientoAnteriorId}/></div>}
      {continuaciones.length>0 && <div className="maintenance-trace"><h5>Intervenciones vinculadas</h5><ul>{continuaciones.map(item=><li key={item.id}><b>{item.titulo}</b><span>{item.estado.replaceAll('_',' ')} · {item.fechaInicio || 'Sin fecha'}</span><ReportReference value={item.id}/></li>)}</ul></div>}
      {!s?.historialRevision && <p className="work-hint">Sin historial de revisión registrado.</p>}
    </details>
  </section>;
}
