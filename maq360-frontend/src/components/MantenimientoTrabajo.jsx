import { useRef, useState } from 'react';
import { Check, Save, Send, Wrench } from 'lucide-react';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import './MantenimientoTrabajo.css';
import ContinuacionMantenimiento from './ContinuacionMantenimiento';

const fecha = (v) => v ? new Date(v).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'No registrado';
export default function MantenimientoTrabajo({ orden, esJefe, onUpdated, equipo = [], ordenes = [], maquina }) {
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

  return <section className="maintenance-workspace" aria-label={`Intervención ${orden.titulo}`}>
    {!s ? <p className="work-hint" role="status">El ciclo ampliado está pendiente de integrar en el backend. No se habilitan acciones hasta completar la migración autorizada.</p> : <>
      <dl className="maintenance-dates"><div><dt>Inicio real</dt><dd>{fecha(s.inicioReal)}</dd></div><div><dt>Enviado a revisión</dt><dd>{fecha(s.enviadoAt)}</dd></div><div><dt>Resultado técnico</dt><dd>{s.resultado === 'COMPLETO' ? 'Completo' : s.resultado === 'INCOMPLETO' ? 'Incompleto' : 'No registrado'}</dd></div></dl>
      {orden.fechaLimite && orden.fechaLimite < hoy && !['COMPLETADA','CANCELADA'].includes(orden.estado) && <p className="work-hint">Plazo vencido · la fecha límite se conserva.</p>}
      {error && <p role="alert" className="work-message work-message--error">{error} Los textos escritos se conservan. Actualiza los datos antes de volver a intentar.</p>}
      {aviso && <p role="status" className="work-message work-message--success"><Check size={16}/>{aviso}</p>}
      {version !== s.version && <p role="alert" className="work-hint">Existe una versión más reciente. Copia tu borrador y vuelve a abrir esta vista antes de editar.</p>}
      {!esJefe && ['PENDIENTE','BLOQUEADA'].includes(orden.estado) && <button type="button" className="work-action" disabled={ocupado || !!orden.fechaInicio && orden.fechaInicio > hoy} onClick={() => ejecutar('INICIAR')}><Wrench size={15}/>{orden.estado === 'BLOQUEADA' ? 'Reanudar mantenimiento' : 'Iniciar mantenimiento'}</button>}
      {editable && <div className="maintenance-editor">
        <h4>Informe de trabajo</h4><p>Registra diagnóstico, daños encontrados, trabajos realizados y observaciones. Guardar avances no envía el informe.</p>
        <label>Diagnóstico y trabajos realizados<textarea maxLength={4000} rows={7} value={informe} onChange={e=>setInforme(e.target.value)} disabled={ocupado}/></label>
        <label>Materiales utilizados<textarea maxLength={4000} rows={3} value={materiales} onChange={e=>setMateriales(e.target.value)} disabled={ocupado}/></label>
        <div className="maintenance-buttons"><button type="button" className="work-action maintenance-button--draft" disabled={ocupado} onClick={()=>ejecutar('GUARDAR')}><Save size={15}/>{ocupado ? 'Procesando…' : 'Guardar avances'}</button><button type="button" className="work-action maintenance-button--send" disabled={ocupado || !informe.trim()} onClick={()=>setConfirmacion(true)}><Send size={15}/>Finalizar y enviar a revisión</button></div>
        {confirmacion && <fieldset className="maintenance-confirm"><legend>Confirmar envío al jefe</legend><p>El informe dejará de ser editable durante la revisión. La máquina no vuelve automáticamente a operación.</p><label>Resultado técnico<select value={resultado} onChange={e=>setResultado(e.target.value)} disabled={ocupado}><option value="">Selecciona un resultado</option><option value="COMPLETO">Mantenimiento completo</option><option value="INCOMPLETO">Mantenimiento incompleto</option></select></label><label>Actividades pendientes o impedimentos {resultado==='INCOMPLETO' && '(obligatorio, mínimo 10 caracteres)'}<textarea maxLength={4000} rows={3} value={pendientes} onChange={e=>setPendientes(e.target.value)} disabled={ocupado}/></label><div className="maintenance-buttons"><button type="button" className="work-action" disabled={ocupado} onClick={()=>setConfirmacion(false)}>Seguir editando</button><button type="button" className="work-action maintenance-button--send" disabled={ocupado || !resultado || resultado==='INCOMPLETO' && pendientes.trim().length<10} onClick={()=>ejecutar('ENVIAR')}>Confirmar envío</button></div></fieldset>}
      </div>}
      {!editable && s.pendientes && <p className="work-card__review-note"><b>Actividades pendientes:</b> {s.pendientes}</p>}
      {esJefe && orden.estado==='EN_REVISION' && <div className="maintenance-editor"><h4>Revisión del jefe</h4><p>Aprobar acepta el informe; no autoriza operar la máquina. El contenido técnico es de consulta.</p><label>Observaciones del jefe<textarea maxLength={4000} rows={3} value={comentario} onChange={e=>setComentario(e.target.value)} disabled={ocupado}/></label><div className="maintenance-buttons"><button type="button" className="work-action maintenance-button--approve" disabled={ocupado} onClick={()=>ejecutar('APROBAR')}>Aprobar informe</button><button type="button" className="work-action maintenance-button--return" disabled={ocupado || !comentario.trim()} onClick={()=>ejecutar('DEVOLVER')}>Devolver al técnico</button></div></div>}
      {s.historialRevision && <details className="maintenance-history"><summary>Historial de revisión</summary><p>{s.historialRevision}</p><small>Última revisión: {fecha(s.revisadoAt)}</small></details>}
      {orden.estado==='COMPLETADA' && <p className="work-hint">Informe aprobado. {s.resultado==='INCOMPLETO' ? 'La máquina debe permanecer indisponible hasta completar una intervención segura.' : 'El jefe decide por separado si la máquina puede volver a operar.'}</p>}
      <ContinuacionMantenimiento orden={orden} esJefe={esJefe} equipo={equipo} ordenes={ordenes} maquina={maquina} onUpdated={onUpdated}/>
    </>}
  </section>;
}
