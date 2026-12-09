import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarClock, Check, ClipboardList, RefreshCw, ShieldAlert, Wrench, ChevronDown, Plus, Search, Clock3, CirclePlay, ClipboardCheck, CheckCheck } from 'lucide-react';
import MaintenanceDisclosure from '../components/MaintenanceDisclosure';
import MantenimientoTrabajo from '../components/MantenimientoTrabajo';
import { ReportLoading, ReportReference } from '../components/ReportElements';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { usuarioService } from '../services/usuarioService';
import './OrdenesTrabajoPage.css';
import './OrdenesTrabajoReview.css';
import './OrdenesTrabajoMaintenance.css';
import { countMaintenanceStates, maintenanceIndicators } from '../utils/maintenanceSummary';

const tipoLabel = { OPERACION: 'Operación', INSPECCION: 'Inspección', MANTENIMIENTO: 'Mantenimiento', REPORTE_FALLA: 'Reporte de falla' };
const estadoLabel = { PENDIENTE: 'Pendiente', EN_PROGRESO: 'En progreso', BLOQUEADA: 'Bloqueada', EN_REVISION: 'En revisión del jefe', COMPLETADA: 'Aprobada', CANCELADA: 'Cancelada' };
const prioridadLabel = { BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta', URGENTE: 'Urgente' };
const fechaCorta = (valor) => valor ? new Date(valor + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Sin fecha';
const indicadoresMantenimiento = maintenanceIndicators.map(([estado,nombre],index) => [estado,nombre,[Clock3,CirclePlay,ClipboardCheck,CheckCheck][index]]);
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
  const [programacionAbierta, setProgramacionAbierta] = useState(false);
  const [detallesAbiertos, setDetallesAbiertos] = useState({});
  const [ordenes, setOrdenes] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [form, setForm] = useState(newTask);
  const [notas, setNotas] = useState({});
  const [materiales, setMateriales] = useState({});
  const [asignaciones, setAsignaciones] = useState({});
  const [busqueda, setBusqueda] = useState('');
  const [prioridadFiltro, setPrioridadFiltro] = useState('');
  const [filtro, setFiltro] = useState('TODOS');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [lista, inventario, personas] = await Promise.all([ordenTrabajoService.listar(), esJefe ? maquinaService.listar() : Promise.resolve([]), esJefe ? usuarioService.listarEquipo() : Promise.resolve([])]);
      setOrdenes(lista); setEquipo(personas);
      setMaquinas(esJefe ? inventario : await maquinaService.consultarRelacionadas(lista.map((orden) => orden.maquinaId)));
    } catch (e) { setError(e.message || 'No se pudieron cargar las tareas.'); }
    finally { setCargando(false); }
  }, [esJefe]);

  useEffect(() => { cargar(); }, [cargar]);

  const resumenMantenimiento = countMaintenanceStates(ordenes);
  const empleadosActivos = equipo.filter((persona) => persona.activo && persona.rol !== 'ADMINISTRADOR');
  const empleadosPermitidos = useMemo(() => empleadosActivos.filter((persona) => {
    if (form.tipo === 'MANTENIMIENTO' || form.tipo === 'REPORTE_FALLA') return persona.rol === 'TECNICO';
    if (form.tipo === 'OPERACION') return persona.rol === 'OPERARIO';
    return true;
  }), [empleadosActivos, form.tipo]);
  const maquinasPorId = useMemo(() => Object.fromEntries(maquinas.map((maquina) => [maquina.id, maquina])), [maquinas]);
  const ordenesFiltradas = ordenes.filter((orden) =>
    (!soloMantenimiento || orden.tipo === 'MANTENIMIENTO' || (!esJefe && orden.asignadoAId === usuario?.id)) && (filtro === 'TODOS' || orden.estado === filtro) && (!busqueda || [orden.titulo, orden.descripcion, maquinasPorId[orden.maquinaId]?.nombre, maquinasPorId[orden.maquinaId]?.codigoInterno].join(' ').toLowerCase().includes(busqueda.toLowerCase())) && (!prioridadFiltro || orden.prioridad === prioridadFiltro)).sort((a,b) => esJefe ? Number(b.estado==='EN_REVISION')-Number(a.estado==='EN_REVISION') : 0);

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

  const cambiarEstado = (orden, estado) => ejecutar(
    () => ordenTrabajoService.cambiarEstado(orden.id, estado, notas[orden.id] || null, materiales[orden.id] || ''),
    estado === 'EN_REVISION' ? 'Informe enviado al jefe para su revisión.' : estado === 'BLOQUEADA' ? 'Orden marcada como bloqueada.' : 'Orden iniciada.'
  );

  const asignar = (orden) => {
    const empleadoId = asignaciones[orden.id];
    if (!empleadoId) { setError('Selecciona un empleado activo para asignar la orden.'); return; }
    ejecutar(() => ordenTrabajoService.asignar(orden.id, empleadoId), 'Reporte asignado correctamente.');
  };

  return <section className={`work-page${soloMantenimiento ? ' work-page--maintenance' : ''}${soloMantenimiento && !esJefe ? ' work-page--technician' : ''}`}>
    <header className="work-heading"><div><span className="work-eyebrow">{esJefe ? 'COORDINACIÓN DE PLANTA' : esOperario ? 'OPERACIÓN DE PLANTA' : 'MANTENIMIENTO TÉCNICO'}</span><h1>{soloMantenimiento ? (esJefe ? 'Mantenimientos' : 'Mis mantenimientos') : esJefe ? 'Órdenes de trabajo' : 'Mis tareas'}</h1><p>{soloMantenimiento ? (esJefe ? 'Programa mantenimientos, revisa informes y coordina el trabajo de tu equipo.' : 'Consulta tus mantenimientos, registra avances y da seguimiento a tus informes.') : esJefe ? 'Asigna trabajo con contexto y mantén cada reporte bajo seguimiento.' : 'Consulta tus asignaciones, informa bloqueos y deja registro de lo realizado.'}</p></div><div className="maintenance-page-actions">{soloMantenimiento && esJefe && <button type="button" className="maintenance-primary" id="maintenance-create-toggle" aria-expanded={programacionAbierta} aria-controls="maintenance-create-panel" onClick={()=>setProgramacionAbierta(v=>!v)}><Plus size={17}/>{programacionAbierta ? 'Cerrar programación' : 'Programar mantenimiento'}<ChevronDown size={16} className={programacionAbierta ? 'maintenance-chevron is-open' : 'maintenance-chevron'}/></button>}<button className="work-refresh" type="button" onClick={cargar}><RefreshCw size={15} /> Actualizar</button></div></header>

    {error && <p className="work-message work-message--error" role="alert"><AlertTriangle size={16} />{error}</p>}
    {aviso && <p className="work-message work-message--success" role="status"><Check size={16} />{aviso}</p>}

    {esJefe && <MaintenanceDisclosure open={!soloMantenimiento || programacionAbierta} id="maintenance-create-panel" labelledBy={soloMantenimiento ? 'maintenance-create-toggle' : undefined}><form className="work-create" onSubmit={crearOrden}>
      <div className="work-create__heading"><span><ClipboardList size={18} /></span><div><h2>{soloMantenimiento ? 'Programar un mantenimiento' : 'Asignar nuevo trabajo'}</h2><p>{soloMantenimiento ? 'Asigna una misión de revisión. El técnico tendrá cinco días hábiles para enviar su informe.' : 'El empleado recibirá la orden en su panel personal.'}</p></div></div>
      <div className="work-form-grid">
        {!soloMantenimiento && <label>Tipo de trabajo<select required value={form.tipo} onChange={(e) => { setForm({ ...form, tipo: e.target.value, empleadoId: '' }); }}><option value="MANTENIMIENTO">Mantenimiento · técnico</option><option value="OPERACION">Operación · operario</option><option value="INSPECCION">Inspección · cualquiera</option></select></label>}
        <label>{soloMantenimiento ? 'Técnico responsable' : 'Asignar a'}<select required value={form.empleadoId} onChange={(e) => setForm({ ...form, empleadoId: e.target.value })}><option value="">Selecciona {soloMantenimiento ? 'un técnico' : 'un empleado'}</option>{empleadosPermitidos.map((persona) => <option key={persona.id} value={persona.id}>{persona.nombreCompleto} · {persona.rol === 'TECNICO' ? 'Técnico' : 'Operario'}</option>)}</select></label>
        <label>Máquina relacionada<select required={soloMantenimiento} value={form.maquinaId} onChange={(e) => setForm({ ...form, maquinaId: e.target.value })}><option value="">{soloMantenimiento ? 'Selecciona una máquina' : 'Sin máquina específica'}</option>{maquinas.map((maquina) => <option key={maquina.id} value={maquina.id}>{maquina.codigoInterno} · {maquina.nombre}</option>)}</select></label>
        {!soloMantenimiento && <label>Prioridad<select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="URGENTE">Urgente</option></select></label>}
        <label className="work-form-grid__wide">Título<input required maxLength="150" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej. Inspeccionar vibración en el motor" /></label>
        <label className="work-form-grid__wide">Instrucciones<textarea required maxLength="4000" rows="3" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Describe el objetivo, condiciones de seguridad y resultado esperado." /></label>
        {soloMantenimiento ? <><label>Fecha de inicio<input required type="date" min={hoyISO()} value={form.fechaInicio} onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}/></label><div className="work-deadline-preview"><CalendarClock size={16}/><span><b>Fecha límite</b><small>{form.fechaInicio ? fechaCorta(calcularFechaLimiteMantenimiento(form.fechaInicio)) : 'Selecciona una fecha de inicio'} · cinco días hábiles después</small></span></div></> : <label>Fecha límite<input type="date" min={hoyISO()} value={form.fechaLimite} onChange={(e) => setForm({ ...form, fechaLimite: e.target.value })} /></label>}
        <button className="work-submit" type="submit" disabled={guardando || !empleadosPermitidos.length || (soloMantenimiento && !maquinas.length)}><ClipboardList size={15} /> {soloMantenimiento ? 'Programar mantenimiento' : 'Asignar orden'} <ArrowRight size={15} /></button>
      </div>
      {!empleadosPermitidos.length && <p className="work-hint">No hay empleados activos disponibles para este tipo. Revisa el módulo Equipo.</p>}
    </form></MaintenanceDisclosure>}


    {soloMantenimiento && !cargando && !error && <div className="maintenance-stats">{indicadoresMantenimiento.map(([estado,nombre,Icono])=><div className={`maintenance-stat maintenance-stat--${estado.toLowerCase()}`} key={estado}><span><Icono size={17}/>{nombre}</span><b>{resumenMantenimiento[estado] || 0}</b></div>)}</div>}
    {soloMantenimiento && <div className="maintenance-filter"><label>Buscar mantenimiento<span className="maintenance-search"><Search size={17}/><input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Asunto, máquina o descripción"/></span></label><label>Prioridad<select value={prioridadFiltro} onChange={e=>setPrioridadFiltro(e.target.value)}><option value="">Todas las prioridades</option>{Object.entries(prioridadLabel).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Estado<select value={filtro} onChange={e=>setFiltro(e.target.value)}><option value="TODOS">Todos los estados</option>{Object.entries(estadoLabel).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>}
    <div className="work-list-heading"><div><span className="work-eyebrow">SEGUIMIENTO</span><h2>{soloMantenimiento ? (esJefe ? 'Mantenimientos programados' : 'Tus mantenimientos asignados') : esJefe ? 'Actividad de la empresa' : 'Trabajo asignado'}</h2></div>{!soloMantenimiento && <select aria-label="Filtrar por estado" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="TODOS">Todos los estados</option>{Object.entries(estadoLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>}</div>
    {error && !ordenes.length ? null : cargando ? <ReportLoading label={soloMantenimiento ? 'Cargando mantenimientos' : 'Cargando órdenes'} /> : !ordenesFiltradas.length ? <div className="work-empty"><ClipboardList size={24} /><b>{soloMantenimiento ? 'No hay mantenimientos en esta vista' : 'No hay órdenes en esta vista'}</b><span>{esJefe ? 'Los mantenimientos programados y sus informes aparecerán aquí.' : 'Cuando el jefe te asigne una revisión, la encontrarás aquí.'}</span></div> : <div className="work-list">{ordenesFiltradas.map((orden) => {
      const maquina = maquinasPorId[orden.maquinaId];
      const asignado = equipo.find((persona) => persona.id === orden.asignadoAId);
      const noIniciaAun = soloMantenimiento && orden.fechaInicio && orden.fechaInicio > hoyISO();
      const puedeActualizar = !esJefe && orden.asignadoAId === usuario?.id && !noIniciaAun && !['EN_REVISION', 'COMPLETADA', 'CANCELADA'].includes(orden.estado);
      const proxima = orden.estado === 'PENDIENTE' ? 'EN_PROGRESO' : orden.estado === 'BLOQUEADA' ? 'EN_PROGRESO' : null;
      const compacta = soloMantenimiento && orden.tipo === 'MANTENIMIENTO';
      const abierta = !!detallesAbiertos[orden.id];
      const detalleId = 'maintenance-details-' + orden.id;
      const toggleId = 'maintenance-toggle-' + orden.id;
      const accionPrincipal = !esJefe && orden.asignadoAId === usuario?.id && orden.seguimiento && !noIniciaAun
        ? orden.estado === 'PENDIENTE' ? 'Iniciar mantenimiento' : ['EN_PROGRESO','BLOQUEADA'].includes(orden.estado) ? 'Continuar mantenimiento' : 'Ver detalles'
        : esJefe && orden.estado === 'EN_REVISION' && orden.seguimiento ? 'Revisar informe' : 'Ver detalles';
      const accionesGestion = <>
        {esJefe && orden.estado !== 'COMPLETADA' && orden.estado !== 'CANCELADA' && <button className="work-cancel" type="button" onClick={() => ejecutar(() => ordenTrabajoService.cancelar(orden.id), 'Orden cancelada.')} disabled={guardando}>Cancelar orden</button>}
        {esJefe && orden.estado === 'COMPLETADA' && maquina && ['MANTENIMIENTO', 'REPORTE_FALLA'].includes(orden.tipo) && <label className={"work-machine-state machine-state--"+maquina.estadoOperativo.toLowerCase()}>Estado confirmado de {maquina.codigoInterno}<select value={maquina.estadoOperativo} onChange={(e) => ejecutar(() => maquinaService.cambiarEstado(maquina.id, e.target.value), 'Estado de máquina actualizado por el jefe.')} disabled={guardando}><option value="EN_ESPERA_MANTENIMIENTO" disabled>En espera de mantenimiento</option><option value="OPERATIVA" disabled={orden.seguimiento?.resultado === 'INCOMPLETO'}>Operativa</option><option value="EN_MANTENIMIENTO">En mantenimiento</option><option value="FUERA_DE_SERVICIO">Fuera de servicio</option></select></label>}
        {esJefe && orden.estado === 'PENDIENTE' && <div className="work-card__actions"><select aria-label="Asignar o reasignar empleado" value={asignaciones[orden.id] || orden.asignadoAId || ''} onChange={(e) => setAsignaciones({ ...asignaciones, [orden.id]: e.target.value })}><option value="">Selecciona un empleado</option>{empleadosActivos.filter((persona) => orden.tipo === 'REPORTE_FALLA' || orden.tipo === 'MANTENIMIENTO' ? persona.rol === 'TECNICO' : orden.tipo === 'OPERACION' ? persona.rol === 'OPERARIO' : true).map((persona) => <option key={persona.id} value={persona.id}>{persona.nombreCompleto} · {persona.rol === 'TECNICO' ? 'Técnico' : 'Operario'}</option>)}</select><button type="button" onClick={() => asignar(orden)} disabled={guardando}>{orden.asignadoAId ? 'Reasignar' : 'Asignar'} <ArrowRight size={14} /></button></div>}
      </>;
      return <article className={`work-card work-card--${orden.prioridad.toLowerCase()}${compacta ? ' maintenance-card maintenance-card--'+orden.estado.toLowerCase()+(abierta ? ' maintenance-card--expanded' : '') : ''}`} key={orden.id}>
        <div className="work-card__stripe" />
        {compacta && <div className="maintenance-card__summary">
          <div className="maintenance-card__heading"><span className="maintenance-card__icon"><Wrench size={20}/></span><div><div className="maintenance-card__title-row"><div className="maintenance-card__title-group"><h3>{orden.mantenimientoAnteriorId ? orden.titulo.replace(/^continuaci[oó]n\s*[·:–—-]\s*/i, '') || orden.titulo : orden.titulo}</h3>{orden.mantenimientoAnteriorId && <span className="maintenance-card__continuation">Continuación</span>}</div><span className={`work-status work-status--${orden.estado.toLowerCase()}`}>{estadoLabel[orden.estado]}</span></div><p className="maintenance-card__machine">{maquina ? <Link to={'/maquinas/'+maquina.id}>{maquina.codigoInterno + ' · ' + maquina.nombre}</Link> : 'Máquina vinculada a la orden'}</p></div></div>
          <div className="maintenance-card__bottom"><dl><div><dt>Prioridad</dt><dd><span className={`work-priority work-priority--${orden.prioridad.toLowerCase()}`}/>{prioridadLabel[orden.prioridad]}</dd></div><div><dt>Fecha límite</dt><dd><CalendarClock size={14}/>{fechaCorta(orden.fechaLimite)}</dd></div>{(esJefe || orden.asignadoAId !== usuario?.id) && <div><dt>Técnico responsable</dt><dd>{asignado?.nombreCompleto || (!esJefe && orden.asignadoAId === usuario?.id ? usuario.nombreCompleto : 'Sin asignar')}</dd></div>}{orden.seguimiento?.resultado && <div><dt>Resultado técnico</dt><dd className={`maintenance-result maintenance-result--${orden.seguimiento.resultado.toLowerCase()}`}>{orden.seguimiento.resultado === 'COMPLETO' ? 'Completo' : 'Incompleto'}</dd></div>}</dl>
          <button type="button" className={`maintenance-open${orden.estado==='EN_REVISION' && esJefe ? ' maintenance-open--review' : ''}`} id={toggleId} aria-expanded={abierta} aria-controls={detalleId} onClick={()=>setDetallesAbiertos(v=>({...v,[orden.id]:!v[orden.id]}))}>{abierta ? 'Cerrar detalles' : accionPrincipal}<ChevronDown size={17} className={abierta ? 'maintenance-chevron is-open' : 'maintenance-chevron'}/></button></div>
        </div>}
        <MaintenanceDisclosure open={!compacta || abierta} id={detalleId} labelledBy={compacta ? toggleId : undefined}>
        <div className={compacta ? 'maintenance-card__details' : undefined}>
        {!compacta && <>
        <div className="work-card__top"><span className={`work-chip work-chip--${orden.tipo.toLowerCase()}`}>{orden.tipo === 'REPORTE_FALLA' ? <ShieldAlert size={13} /> : <Wrench size={13} />}{tipoLabel[orden.tipo]}</span><span className={`work-status work-status--${orden.estado.toLowerCase()}`}>{estadoLabel[orden.estado]}</span></div>
        <h3>{orden.titulo}</h3>{orden.tipo==='MANTENIMIENTO' && <ReportReference value={orden.id}/> }<p className="work-card__description">{orden.descripcion}</p>
        <div className="work-card__meta"><span><b>Prioridad</b><i className={`work-priority work-priority--${orden.prioridad.toLowerCase()}`} />{prioridadLabel[orden.prioridad]}</span><span><b>Máquina</b>{orden.maquinaId ? <Link to={`/maquinas/${orden.maquinaId}`}>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'Ver ficha de la máquina'}</Link> : 'General'}</span>{soloMantenimiento && <span><b>Fecha de inicio</b><span className="work-date"><CalendarClock size={13} />{fechaCorta(orden.fechaInicio)}</span></span>}<span><b>Fecha límite</b><span className="work-date"><CalendarClock size={13} />{fechaCorta(orden.fechaLimite)}</span></span>{esJefe && <span><b>Responsable</b>{asignado?.nombreCompleto || 'Sin asignar'}</span>}</div>
        {orden.informe && <p className="work-card__report"><b>Último informe:</b> {orden.informe}</p>}
        {noIniciaAun && <p className="work-card__report">Este mantenimiento se puede iniciar desde {fechaCorta(orden.fechaInicio)}.</p>}
        {orden.materialesUsados && <p className="work-card__report"><b>Materiales registrados:</b> {orden.materialesUsados}</p>}
        </>}
        {compacta && <section className="maintenance-section maintenance-request"><h4>Actividad solicitada</h4><p className="work-card__description">{orden.descripcion || 'Sin descripción registrada.'}</p></section>}
        {esJefe && orden.tipo === 'REPORTE_FALLA' && <p className="work-card__reporter">Reportado por: {equipo.find((persona) => persona.id === orden.creadoPorId)?.nombreCompleto || 'Empleado de la empresa'}</p>}
        {!compacta && orden.comentarioRevision && <p className="work-card__review-note"><b>Devolución del jefe:</b> {orden.comentarioRevision}</p>}
        {orden.tipo !== 'MANTENIMIENTO' && esJefe && orden.estado === 'EN_REVISION' && <div className="work-card__review"><label>Observación de revisión<textarea rows="2" value={notas[orden.id] || ''} onChange={(e) => setNotas({ ...notas, [orden.id]: e.target.value })} placeholder="Obligatoria si devuelves la tarea para corrección." /></label><div><button type="button" className="work-action work-action--complete" onClick={() => ejecutar(() => ordenTrabajoService.revisar(orden.id, true, notas[orden.id] || null), 'Trabajo aprobado y cerrado.')} disabled={guardando}><Check size={14} /> Aprobar trabajo</button><button type="button" className="work-action work-action--blocked" onClick={() => ejecutar(() => ordenTrabajoService.revisar(orden.id, false, notas[orden.id]), 'Trabajo devuelto al empleado.')} disabled={guardando || !notas[orden.id]?.trim()}>Solicitar corrección</button></div></div>}
        {!compacta && accionesGestion}
        {orden.tipo !== 'MANTENIMIENTO' && puedeActualizar && <div className="work-card__employee"><label>{orden.estado === 'BLOQUEADA' && orden.comentarioRevision ? 'Corrección solicitada por el jefe' : 'Informe de avance'}<textarea rows="2" value={notas[orden.id] || ''} onChange={(e) => setNotas({ ...notas, [orden.id]: e.target.value })} placeholder="Obligatorio al bloquear o enviar a revisión; describe lo realizado." /></label>{orden.estado === 'EN_PROGRESO' && orden.tipo !== 'OPERACION' && <label>Materiales o repuestos utilizados<textarea rows="2" maxLength={4000} value={materiales[orden.id] || ''} onChange={(e) => setMateriales({ ...materiales, [orden.id]: e.target.value })} placeholder="Ej. 2 filtros, 1.5 L de lubricante; deja vacío si no aplica." /></label>}<div>{proxima && <button type="button" className="work-action" onClick={() => cambiarEstado(orden, proxima)} disabled={guardando}>{orden.estado === 'BLOQUEADA' ? 'Reanudar tarea' : 'Iniciar tarea'} <ArrowRight size={14} /></button>}{orden.estado === 'EN_PROGRESO' && <><button type="button" className="work-action work-action--blocked" onClick={() => cambiarEstado(orden, 'BLOQUEADA')} disabled={guardando || !notas[orden.id]?.trim()}>Marcar bloqueada</button><button type="button" className="work-action work-action--complete" onClick={() => cambiarEstado(orden, 'EN_REVISION')} disabled={guardando || !notas[orden.id]?.trim()}><Check size={14} /> Enviar a revisión</button></>}</div></div>}
        {orden.tipo === 'MANTENIMIENTO' && (esJefe || orden.asignadoAId===usuario?.id) && <MantenimientoTrabajo orden={orden} esJefe={esJefe} onUpdated={cargar} equipo={equipo} ordenes={ordenes} maquina={maquina} accionesGestion={compacta ? accionesGestion : null} compacta={compacta}/>}
        </div></MaintenanceDisclosure>
      </article>;
    })}</div>}
  </section>;
}
