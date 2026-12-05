import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarClock, Check, ClipboardList, RefreshCw, ShieldAlert, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { usuarioService } from '../services/usuarioService';
import './OrdenesTrabajoPage.css';
import './OrdenesTrabajoReview.css';
import './OrdenesTrabajoMaintenance.css';

const tipoLabel = { OPERACION: 'Operación', INSPECCION: 'Inspección', MANTENIMIENTO: 'Mantenimiento', REPORTE_FALLA: 'Reporte de falla' };
const estadoLabel = { PENDIENTE: 'Pendiente', EN_PROGRESO: 'En progreso', BLOQUEADA: 'Bloqueada', EN_REVISION: 'En revisión del jefe', COMPLETADA: 'Aprobada', CANCELADA: 'Cancelada' };
const prioridadLabel = { BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta', URGENTE: 'Urgente' };
const hoyISO = () => {
  const hoy = new Date();
  const año = hoy.getFullYear(); const mes = String(hoy.getMonth() + 1).padStart(2, '0'); const dia = String(hoy.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};
const newTask = { maquinaId: '', empleadoId: '', tipo: 'MANTENIMIENTO', titulo: '', descripcion: '', prioridad: 'MEDIA', fechaInicio: hoyISO(), fechaLimite: '' };

function calcularFechaLimiteMantenimiento(fechaSeleccionada) {
  if (!fechaSeleccionada) return '';
  const fecha = new Date(`${fechaSeleccionada}T12:00:00`);
  let diasHabiles = 0;
  while (diasHabiles < 5) {
    fecha.setDate(fecha.getDate() + 1);
    if (fecha.getDay() !== 0 && fecha.getDay() !== 6) diasHabiles += 1;
  }
  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
}

export default function OrdenesTrabajoPage({ soloMantenimiento = false }) {
  const { usuario } = useAuth();
  const esJefe = usuario?.rol === 'ADMINISTRADOR';
  const esOperario = usuario?.rol === 'OPERARIO';
  const [ordenes, setOrdenes] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [form, setForm] = useState(newTask);
  const [reporte, setReporte] = useState({ maquinaId: '', titulo: '', descripcion: '', prioridad: 'ALTA' });
  const [notas, setNotas] = useState({});
  const [materiales, setMateriales] = useState({});
  const [asignaciones, setAsignaciones] = useState({});
  const [filtro, setFiltro] = useState('TODOS');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const results = await Promise.all([ordenTrabajoService.listar(), maquinaService.listar(), esJefe ? usuarioService.listarEquipo() : Promise.resolve([])]);
      setOrdenes(results[0]); setMaquinas(results[1]); setEquipo(results[2]);
    } catch (e) { setError(e.message || 'No se pudieron cargar las tareas.'); }
    finally { setCargando(false); }
  }, [esJefe]);

  useEffect(() => { cargar(); }, [cargar]);

  const empleadosActivos = equipo.filter((persona) => persona.activo && persona.rol !== 'ADMINISTRADOR');
  const empleadosPermitidos = useMemo(() => empleadosActivos.filter((persona) => {
    if (form.tipo === 'MANTENIMIENTO' || form.tipo === 'REPORTE_FALLA') return persona.rol === 'TECNICO';
    if (form.tipo === 'OPERACION') return persona.rol === 'OPERARIO';
    return true;
  }), [empleadosActivos, form.tipo]);
  const maquinasPorId = useMemo(() => Object.fromEntries(maquinas.map((maquina) => [maquina.id, maquina])), [maquinas]);
  const ordenesFiltradas = ordenes.filter((orden) =>
    (!soloMantenimiento || orden.tipo === 'MANTENIMIENTO') && (filtro === 'TODOS' || orden.estado === filtro));

  const ejecutar = async (accion, exito) => {
    setGuardando(true); setError(''); setAviso('');
    try { await accion(); setAviso(exito); await cargar(); return true; }
    catch (e) { setError(e.message || 'No se pudo completar la acción.'); return false; }
    finally { setGuardando(false); }
  };

  const crearOrden = async (event) => {
    event.preventDefault();
    const datos = { ...form, tipo: soloMantenimiento ? 'MANTENIMIENTO' : form.tipo,
      maquinaId: form.maquinaId || null,
      fechaLimite: soloMantenimiento ? null : form.fechaLimite || null };
    if (await ejecutar(() => ordenTrabajoService.crear(datos), soloMantenimiento ? 'Mantenimiento asignado al técnico con plazo de cinco días hábiles.' : 'La orden quedó asignada.')) setForm(newTask);
  };

  const reportarFalla = async (event) => {
    event.preventDefault();
    if (await ejecutar(() => ordenTrabajoService.reportar({ ...reporte, maquinaId: reporte.maquinaId || null }), 'El jefe ya puede revisar el reporte y asignarlo a un técnico.')) setReporte({ maquinaId: '', titulo: '', descripcion: '', prioridad: 'ALTA' });
  };

  const cambiarEstado = (orden, estado) => ejecutar(
    () => ordenTrabajoService.cambiarEstado(orden.id, estado, notas[orden.id] || null, materiales[orden.id] || ''),
    estado === 'EN_REVISION' ? 'Informe enviado al jefe para su revisión.' : estado === 'BLOQUEADA' ? 'Orden marcada como bloqueada.' : 'Orden iniciada.'
  );

  const asignar = (orden) => {
    const empleadoId = asignaciones[orden.id];
    if (!empleadoId) { setError('Selecciona un empleado activo para asignar la orden.'); return; }
    ejecutar(() => ordenTrabajoService.asignar(orden.id, empleadoId), 'Reporte asignado correctamente.');
  };

  return <section className="work-page">
    <header className="work-heading"><div><span className="work-eyebrow">{esJefe ? 'COORDINACIÓN DE PLANTA' : esOperario ? 'OPERACIÓN DE PLANTA' : 'MANTENIMIENTO TÉCNICO'}</span><h1>{soloMantenimiento ? (esJefe ? 'Mantenimientos' : 'Mis mantenimientos') : esJefe ? 'Órdenes de trabajo' : 'Mis tareas'}</h1><p>{soloMantenimiento ? (esJefe ? 'Asigna una revisión a un técnico y sigue su avance e informe en esta misma sección.' : 'Consulta las revisiones que tienes asignadas, informa bloqueos y envía tu informe al jefe.') : esJefe ? 'Asigna trabajo con contexto y mantén cada reporte bajo seguimiento.' : 'Consulta tus asignaciones, informa bloqueos y deja registro de lo realizado.'}</p></div><button className="work-refresh" type="button" onClick={cargar}><RefreshCw size={15} /> Actualizar</button></header>

    {error && <p className="work-message work-message--error" role="alert"><AlertTriangle size={16} />{error}</p>}
    {aviso && <p className="work-message work-message--success" role="status"><Check size={16} />{aviso}</p>}

    {esJefe && <form className="work-create" onSubmit={crearOrden}>
      <div className="work-create__heading"><span><ClipboardList size={18} /></span><div><h2>{soloMantenimiento ? 'Programar un mantenimiento' : 'Asignar nuevo trabajo'}</h2><p>{soloMantenimiento ? 'Asigna una misión de revisión. El técnico tendrá cinco días hábiles para enviar su informe.' : 'El empleado recibirá la orden en su panel personal.'}</p></div></div>
      <div className="work-form-grid">
        {!soloMantenimiento && <label>Tipo de trabajo<select required value={form.tipo} onChange={(e) => { setForm({ ...form, tipo: e.target.value, empleadoId: '' }); }}><option value="MANTENIMIENTO">Mantenimiento · técnico</option><option value="OPERACION">Operación · operario</option><option value="INSPECCION">Inspección · cualquiera</option></select></label>}
        <label>{soloMantenimiento ? 'Técnico responsable' : 'Asignar a'}<select required value={form.empleadoId} onChange={(e) => setForm({ ...form, empleadoId: e.target.value })}><option value="">Selecciona {soloMantenimiento ? 'un técnico' : 'un empleado'}</option>{empleadosPermitidos.map((persona) => <option key={persona.id} value={persona.id}>{persona.nombreCompleto} · {persona.rol === 'TECNICO' ? 'Técnico' : 'Operario'}</option>)}</select></label>
        <label>Máquina relacionada<select required={soloMantenimiento} value={form.maquinaId} onChange={(e) => setForm({ ...form, maquinaId: e.target.value })}><option value="">{soloMantenimiento ? 'Selecciona una máquina' : 'Sin máquina específica'}</option>{maquinas.map((maquina) => <option key={maquina.id} value={maquina.id}>{maquina.codigoInterno} · {maquina.nombre}</option>)}</select></label>
        {!soloMantenimiento && <label>Prioridad<select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="URGENTE">Urgente</option></select></label>}
        <label className="work-form-grid__wide">Título<input required maxLength="150" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej. Inspeccionar vibración en el motor" /></label>
        <label className="work-form-grid__wide">Instrucciones<textarea required maxLength="4000" rows="3" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Describe el objetivo, condiciones de seguridad y resultado esperado." /></label>
        {soloMantenimiento ? <><label>Fecha de inicio<input required type="date" min={hoyISO()} value={form.fechaInicio} onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}/></label><div className="work-deadline-preview"><CalendarClock size={16}/><span><b>Fecha límite</b><small>{calcularFechaLimiteMantenimiento(form.fechaInicio) || 'Selecciona una fecha de inicio'} · cinco días hábiles después</small></span></div></> : <label>Fecha límite<input type="date" min={hoyISO()} value={form.fechaLimite} onChange={(e) => setForm({ ...form, fechaLimite: e.target.value })} /></label>}
        <button className="work-submit" type="submit" disabled={guardando || !empleadosPermitidos.length || (soloMantenimiento && !maquinas.length)}><ClipboardList size={15} /> {soloMantenimiento ? 'Programar mantenimiento' : 'Asignar orden'} <ArrowRight size={15} /></button>
      </div>
      {!empleadosPermitidos.length && <p className="work-hint">No hay empleados activos disponibles para este tipo. Revisa el módulo Equipo.</p>}
    </form>}

    {esOperario && <form id="reportar" className="work-report" onSubmit={reportarFalla}>
      <div className="work-create__heading"><span className="work-report__icon"><ShieldAlert size={18} /></span><div><h2>Reportar falla o condición insegura</h2><p>El reporte queda visible para tu jefe; no modifica el estado de la máquina.</p></div></div>
      <div className="work-form-grid">
        <label>Máquina afectada<select required value={reporte.maquinaId} onChange={(e) => setReporte({ ...reporte, maquinaId: e.target.value })}><option value="">Selecciona una máquina</option>{maquinas.map((maquina) => <option key={maquina.id} value={maquina.id}>{maquina.codigoInterno} · {maquina.nombre}</option>)}</select></label>
        <label>Prioridad<select value={reporte.prioridad} onChange={(e) => setReporte({ ...reporte, prioridad: e.target.value })}><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="URGENTE">Urgente</option></select></label>
        <label className="work-form-grid__wide">¿Qué observaste?<input required maxLength="150" value={reporte.titulo} onChange={(e) => setReporte({ ...reporte, titulo: e.target.value })} placeholder="Ej. Ruido inusual al arrancar" /></label>
        <label className="work-form-grid__wide">Detalles<textarea required maxLength="4000" rows="3" value={reporte.descripcion} onChange={(e) => setReporte({ ...reporte, descripcion: e.target.value })} placeholder="Describe cuándo ocurre, señales observadas y medidas tomadas para mantener la seguridad." /></label>
        <button className="work-submit work-submit--report" type="submit" disabled={guardando}><ShieldAlert size={15} /> Enviar reporte</button>
      </div>
    </form>}

    <div className="work-list-heading"><div><span className="work-eyebrow">SEGUIMIENTO</span><h2>{soloMantenimiento ? (esJefe ? 'Mantenimientos programados' : 'Tus revisiones asignadas') : esJefe ? 'Actividad de la empresa' : 'Trabajo asignado'}</h2></div><select aria-label="Filtrar por estado" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="TODOS">Todos los estados</option>{Object.entries(estadoLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
    {cargando ? <div className="work-empty">Cargando {soloMantenimiento ? 'mantenimientos' : 'órdenes'}…</div> : !ordenesFiltradas.length ? <div className="work-empty"><ClipboardList size={24} /><b>{soloMantenimiento ? 'No hay mantenimientos en esta vista' : 'No hay órdenes en esta vista'}</b><span>{esJefe ? 'Los mantenimientos programados y sus informes aparecerán aquí.' : 'Cuando el jefe te asigne una revisión, la encontrarás aquí.'}</span></div> : <div className="work-list">{ordenesFiltradas.map((orden) => {
      const maquina = maquinasPorId[orden.maquinaId];
      const asignado = equipo.find((persona) => persona.id === orden.asignadoAId);
      const noIniciaAun = soloMantenimiento && orden.fechaInicio && orden.fechaInicio > hoyISO();
      const puedeActualizar = !esJefe && orden.asignadoAId === usuario?.id && !noIniciaAun && !['EN_REVISION', 'COMPLETADA', 'CANCELADA'].includes(orden.estado);
      const proxima = orden.estado === 'PENDIENTE' ? 'EN_PROGRESO' : orden.estado === 'BLOQUEADA' ? 'EN_PROGRESO' : null;
      return <article className={`work-card work-card--${orden.prioridad.toLowerCase()}`} key={orden.id}>
        <div className="work-card__stripe" />
        <div className="work-card__top"><span className={`work-chip work-chip--${orden.tipo.toLowerCase()}`}>{orden.tipo === 'REPORTE_FALLA' ? <ShieldAlert size={13} /> : <Wrench size={13} />}{tipoLabel[orden.tipo]}</span><span className={`work-status work-status--${orden.estado.toLowerCase()}`}>{estadoLabel[orden.estado]}</span></div>
        <h3>{orden.titulo}</h3><p className="work-card__description">{orden.descripcion}</p>
        <div className="work-card__meta"><span><b>Prioridad</b><i className={`work-priority work-priority--${orden.prioridad.toLowerCase()}`} />{prioridadLabel[orden.prioridad]}</span><span><b>Máquina</b>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'General'}</span>{soloMantenimiento && <span><b>Fecha de inicio</b><span className="work-date"><CalendarClock size={13} />{orden.fechaInicio || '—'}</span></span>}<span><b>Fecha límite</b><span className="work-date"><CalendarClock size={13} />{orden.fechaLimite || 'Sin fecha'}</span></span>{esJefe && <span><b>Responsable</b>{asignado?.nombreCompleto || 'Sin asignar'}</span>}</div>
        {orden.informe && <p className="work-card__report"><b>Último informe:</b> {orden.informe}</p>}
        {noIniciaAun && <p className="work-card__report">Esta revisión se puede iniciar desde {orden.fechaInicio}.</p>}
        {orden.materialesUsados && <p className="work-card__report"><b>Materiales registrados:</b> {orden.materialesUsados}</p>}
        {esJefe && orden.tipo === 'REPORTE_FALLA' && <p className="work-card__reporter">Reportado por: {equipo.find((persona) => persona.id === orden.creadoPorId)?.nombreCompleto || 'Empleado de la empresa'}</p>}
        {orden.comentarioRevision && <p className="work-card__review-note"><b>Devolución del jefe:</b> {orden.comentarioRevision}</p>}
        {esJefe && orden.estado === 'EN_REVISION' && <div className="work-card__review"><label>Observación de revisión<textarea rows="2" value={notas[orden.id] || ''} onChange={(e) => setNotas({ ...notas, [orden.id]: e.target.value })} placeholder="Obligatoria si devuelves la tarea para corrección." /></label><div><button type="button" className="work-action work-action--complete" onClick={() => ejecutar(() => ordenTrabajoService.revisar(orden.id, true, notas[orden.id] || null), 'Trabajo aprobado y cerrado.')} disabled={guardando}><Check size={14} /> Aprobar trabajo</button><button type="button" className="work-action work-action--blocked" onClick={() => ejecutar(() => ordenTrabajoService.revisar(orden.id, false, notas[orden.id]), 'Trabajo devuelto al empleado.')} disabled={guardando || !notas[orden.id]?.trim()}>Solicitar corrección</button></div></div>}
        {esJefe && orden.estado !== 'COMPLETADA' && orden.estado !== 'CANCELADA' && <button className="work-cancel" type="button" onClick={() => ejecutar(() => ordenTrabajoService.cancelar(orden.id), 'Orden cancelada.')} disabled={guardando}>Cancelar orden</button>}
        {esJefe && orden.estado === 'COMPLETADA' && maquina && ['MANTENIMIENTO', 'REPORTE_FALLA'].includes(orden.tipo) && <label className="work-machine-state">Estado confirmado de {maquina.codigoInterno}<select value={maquina.estadoOperativo} onChange={(e) => ejecutar(() => maquinaService.cambiarEstado(maquina.id, e.target.value), 'Estado de máquina actualizado por el jefe.')} disabled={guardando}><option value="OPERATIVA">Operativa</option><option value="EN_MANTENIMIENTO">En mantenimiento</option><option value="FUERA_DE_SERVICIO">Fuera de servicio</option></select></label>}
        {esJefe && orden.estado === 'PENDIENTE' && <div className="work-card__actions"><select aria-label="Asignar o reasignar empleado" value={asignaciones[orden.id] || orden.asignadoAId || ''} onChange={(e) => setAsignaciones({ ...asignaciones, [orden.id]: e.target.value })}><option value="">Selecciona un empleado</option>{empleadosActivos.filter((persona) => orden.tipo === 'REPORTE_FALLA' || orden.tipo === 'MANTENIMIENTO' ? persona.rol === 'TECNICO' : orden.tipo === 'OPERACION' ? persona.rol === 'OPERARIO' : true).map((persona) => <option key={persona.id} value={persona.id}>{persona.nombreCompleto} · {persona.rol === 'TECNICO' ? 'Técnico' : 'Operario'}</option>)}</select><button type="button" onClick={() => asignar(orden)} disabled={guardando}>{orden.asignadoAId ? 'Reasignar' : 'Asignar'} <ArrowRight size={14} /></button></div>}
        {puedeActualizar && <div className="work-card__employee"><label>{orden.estado === 'BLOQUEADA' && orden.comentarioRevision ? 'Corrección solicitada por el jefe' : 'Informe de avance'}<textarea rows="2" value={notas[orden.id] || ''} onChange={(e) => setNotas({ ...notas, [orden.id]: e.target.value })} placeholder="Obligatorio al bloquear o enviar a revisión; describe lo realizado." /></label>{orden.estado === 'EN_PROGRESO' && orden.tipo !== 'OPERACION' && <label>Materiales o repuestos utilizados<textarea rows="2" maxLength={4000} value={materiales[orden.id] || ''} onChange={(e) => setMateriales({ ...materiales, [orden.id]: e.target.value })} placeholder="Ej. 2 filtros, 1.5 L de lubricante; deja vacío si no aplica." /></label>}<div>{proxima && <button type="button" className="work-action" onClick={() => cambiarEstado(orden, proxima)} disabled={guardando}>{orden.estado === 'BLOQUEADA' ? 'Reanudar tarea' : 'Iniciar tarea'} <ArrowRight size={14} /></button>}{orden.estado === 'EN_PROGRESO' && <><button type="button" className="work-action work-action--blocked" onClick={() => cambiarEstado(orden, 'BLOQUEADA')} disabled={guardando || !notas[orden.id]?.trim()}>Marcar bloqueada</button><button type="button" className="work-action work-action--complete" onClick={() => cambiarEstado(orden, 'EN_REVISION')} disabled={guardando || !notas[orden.id]?.trim()}><Check size={14} /> Enviar a revisión</button></>}</div></div>}
      </article>;
    })}</div>}
  </section>;
}
