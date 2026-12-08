import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, ClipboardCheck, RefreshCw, ShieldAlert, Wrench } from 'lucide-react';
import { ReportLoading, ReportReference } from '../components/ReportElements';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import { usuarioService } from '../services/usuarioService';
import './ReportesFallasPage.css';

const labels = { PENDIENTE: 'Pendiente', EN_PROGRESO: 'En atención', BLOQUEADA: 'Bloqueado', EN_REVISION: 'Pendiente de revisión', COMPLETADA: 'Resuelto', CANCELADA: 'Cancelado' };
const prioridades = { BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta', URGENTE: 'Urgente' };

export default function ReportesHistoricos() {
  const { usuario } = useAuth();
  const esJefe = usuario?.rol === 'ADMINISTRADOR';
  const [reportes, setReportes] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [asignaciones, setAsignaciones] = useState({});
  const [notas, setNotas] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [ordenes, inventario, personas] = await Promise.all([
        ordenTrabajoService.listar(), esJefe ? maquinaService.listar() : Promise.resolve([]), esJefe ? usuarioService.listarEquipo() : Promise.resolve([]),
      ]);
      const historial = ordenes.filter((orden) => orden.tipo === 'REPORTE_FALLA');
      setReportes(historial); setEquipo(personas);
      if (esJefe) {
        setMaquinas(inventario);
      } else {
        const horario = await programacionOperadorService.obtenerMiHorario();
        const relacionadas = await maquinaService.consultarRelacionadas([horario?.maquinaId, ...historial.map((orden) => orden.maquinaId)]);
        setMaquinas(relacionadas);
      }
    } catch (e) { setError(e.message || 'No se pudieron cargar los reportes.'); }
    finally { setCargando(false); }
  }, [esJefe]);
  useEffect(() => { cargar(); }, [cargar]);

  const maquinasPorId = useMemo(() => Object.fromEntries(maquinas.map((m) => [m.id, m])), [maquinas]);
  const tecnicos = equipo.filter((p) => p.activo && p.rol === 'TECNICO');
  const pendientes = reportes.filter((r) => r.estado === 'PENDIENTE').length;
  const sinAsignar = reportes.filter((r) => r.estado === 'PENDIENTE' && !r.asignadoAId).length;

  const ejecutar = async (accion, mensaje) => {
    setGuardando(true); setError(''); setAviso('');
    try { await accion(); setAviso(mensaje); await cargar(); return true; }
    catch (e) { setError(e.message || 'No se pudo completar la acción.'); return false; }
    finally { setGuardando(false); }
  };
  const asignar = (orden) => {
    const tecnicoId = asignaciones[orden.id];
    if (!tecnicoId) { setError('Selecciona un técnico para asignar el reporte.'); return; }
    ejecutar(() => ordenTrabajoService.asignar(orden.id, tecnicoId), 'Reporte asignado al técnico.');
  };
  const revisar = (orden, aprobado) => ejecutar(() => ordenTrabajoService.revisar(orden.id, aprobado, notas[orden.id] || null), aprobado ? 'Reporte resuelto y cerrado.' : 'Reporte devuelto al técnico para continuar la atención.');

  return <section className="failure-history">
    <header className="failure-header"><div><span className="failure-eyebrow"><ShieldAlert size={14}/> SEGURIDAD Y CONFIABILIDAD DE PLANTA</span><h2>Registro histórico</h2><p>{esJefe ? 'Reportes registrados antes de la nueva bandeja de novedades.' : 'Consulta el seguimiento y las respuestas de tus reportes anteriores.'}</p></div><button type="button" onClick={cargar} className="failure-refresh"><RefreshCw size={15}/> Actualizar</button></header>
    {error && <p className="failure-message failure-message--error" role="alert"><AlertTriangle size={16}/>{error}</p>}
    {aviso && <p className="failure-message failure-message--success" role="status"><Check size={16}/>{aviso}</p>}

    {cargando ? <ReportLoading /> : error ? null : esJefe ? <>
      <div className="failure-stats"><article><span>REPORTES RECIBIDOS</span><b>{reportes.length}</b><small>En esta empresa</small></article><article className="failure-stats__pending"><span>PENDIENTES</span><b>{pendientes}</b><small>Esperan atención o revisión</small></article><article className="failure-stats__unassigned"><span>SIN TÉCNICO</span><b>{sinAsignar}</b><small>Requieren asignación</small></article></div>
      {cargando ? <div className="failure-empty">Cargando reportes…</div> : !reportes.length ? <div className="failure-empty"><ShieldAlert size={24}/><b>Aún no hay reportes</b><span>Esta sección conserva los reportes del flujo anterior.</span></div> : <div className="failure-list">{reportes.map((orden) => {
        const maquina = maquinasPorId[orden.maquinaId]; const reportante = equipo.find((p) => p.id === orden.creadoPorId); const tecnico = equipo.find((p) => p.id === orden.asignadoAId);
        return <article className={`failure-card failure-card--${orden.prioridad.toLowerCase()}`} key={orden.id}><div className="failure-card__top"><span className="failure-type"><ShieldAlert size={13}/> REPORTE DE FALLA</span><span className={`failure-status failure-status--${orden.estado.toLowerCase()}`}>{labels[orden.estado] || orden.estado}</span></div><h3>{orden.titulo}</h3><ReportReference value={orden.id} /><p className="failure-description">{orden.descripcion}</p><div className="failure-card__details"><span><small>REPORTADO POR</small><b>{reportante?.nombreCompleto || 'Empleado de la empresa'} · {reportante?.rol === 'TECNICO' ? 'Técnico' : 'Operario'}</b></span><span><small>MÁQUINA</small><b>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'Máquina no disponible'}</b></span><span><small>PRIORIDAD</small><b className={`failure-priority failure-priority--${orden.prioridad.toLowerCase()}`}>{prioridades[orden.prioridad] || orden.prioridad}</b></span><span><small>FECHA DEL REPORTE</small><b>{new Date(orden.createdAt).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</b></span></div>
          {tecnico && <p className="failure-assignee"><Wrench size={14}/> Técnico asignado: <b>{tecnico.nombreCompleto}</b></p>}
          {orden.informe && <p className="failure-report-note"><b>Informe técnico:</b> {orden.informe}</p>}
          {orden.comentarioRevision && <p className="failure-report-note"><b>Observación:</b> {orden.comentarioRevision}</p>}
          {orden.estado === 'PENDIENTE' && <div className="failure-assign"><select aria-label="Seleccionar técnico" value={asignaciones[orden.id] || orden.asignadoAId || ''} onChange={(e) => setAsignaciones({ ...asignaciones, [orden.id]: e.target.value })}><option value="">Selecciona un técnico</option>{tecnicos.map((p) => <option key={p.id} value={p.id}>{p.nombreCompleto}</option>)}</select><button type="button" onClick={() => asignar(orden)} disabled={guardando || !tecnicos.length}>{orden.asignadoAId ? 'Reasignar' : 'Asignar'} <ArrowRight size={14}/></button></div>}
          {orden.estado === 'EN_REVISION' && <div className="failure-review"><label>Observación de cierre<textarea rows="2" value={notas[orden.id] || ''} onChange={(e) => setNotas({ ...notas, [orden.id]: e.target.value })} placeholder="Obligatoria si devuelves el reporte al técnico."/></label><div><button type="button" onClick={() => revisar(orden, true)} disabled={guardando}><Check size={14}/> Marcar resuelto</button><button type="button" className="failure-review__return" onClick={() => revisar(orden, false)} disabled={guardando || !notas[orden.id]?.trim()}>Solicitar seguimiento</button></div></div>}
        </article>;
      })}</div>}
    </> : <>
      <div className="failure-list-heading"><div><span className="failure-eyebrow">SEGUIMIENTO PERSONAL</span><h2>Mis reportes</h2></div><span>{reportes.length} report{reportes.length === 1 ? 'e' : 'es'}</span></div>
      {cargando ? <div className="failure-empty">Cargando tus reportes…</div> : !reportes.length ? <div className="failure-empty"><ClipboardCheck size={23}/><b>Aún no has enviado reportes</b><span>Esta sección conserva tus reportes del flujo anterior.</span></div> : <div className="failure-list">{reportes.map((orden) => { const maquina = maquinasPorId[orden.maquinaId]; return <article className={`failure-card failure-card--${orden.prioridad.toLowerCase()}`} key={orden.id}><div className="failure-card__top"><span className="failure-type"><ShieldAlert size={13}/> {prioridades[orden.prioridad] || orden.prioridad}</span><span className={`failure-status failure-status--${orden.estado.toLowerCase()}`}>{labels[orden.estado] || orden.estado}</span></div><h3>{orden.titulo}</h3><ReportReference value={orden.id} /><p className="failure-description">{orden.descripcion}</p><div className="failure-card__details"><span><small>MÁQUINA</small><b>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'Máquina no disponible'}</b></span><span><small>ENVIADO</small><b>{new Date(orden.createdAt).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</b></span></div>{orden.informe && <p className="failure-report-note"><b>Informe técnico:</b> {orden.informe}</p>}{orden.comentarioRevision && <p className="failure-report-note"><b>Respuesta del jefe:</b> {orden.comentarioRevision}</p>}</article>; })}</div>}
    </>}
  </section>;
}
