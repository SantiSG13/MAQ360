import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as motion from 'motion/react-m';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, CheckCheck, ChevronDown, ClipboardList, Clock3, Factory, History, Info, ListFilter, MessageSquare, Plus, RefreshCw, Search, Send, Wrench } from 'lucide-react';
import { ReportLoading, ReportReference } from '../components/ReportElements';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import { reporteOperarioService } from '../services/reporteOperarioService';
import { usuarioService } from '../services/usuarioService';
import ReportesHistoricos from './ReportesHistoricos';
import OperatorReportCard from '../components/OperatorReportCard';
import './ReportesFallasPage.css';

const estados = { PENDIENTE: 'Pendiente de revisión', INFORMATIVO: 'Resuelto como informativo', CONVERTIDO: 'Convertido en mantenimiento' };
const tipos = { MAQUINARIA: 'Problema de maquinaria', INFORMATIVO: 'Novedad informativa' };
const prioridades = { BAJA: 'Baja', MEDIA: 'Media', ALTA: 'Alta', URGENTE: 'Urgente' };
const nuevo = { tipo: 'MAQUINARIA', maquinaId: '', asunto: '', descripcion: '', urgencia: 'MEDIA' };

function Opciones({ valores }) {
  return Object.entries(valores).map(([id, etiqueta]) => <option key={id} value={id}>{etiqueta}</option>);
}
const indexar = (items) => Object.fromEntries(items.map((item) => [item.id, item]));
const nombreMaquina = (m) => m ? `${m.codigoInterno} · ${m.nombre}` : '';
const fechaReporte = (valor) => new Date(valor).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const indicadores = [
  { id: '', label: 'Recibidos', icon: ClipboardList },
  { id: 'PENDIENTE', label: 'Por revisar', icon: Clock3 },
  { id: 'INFORMATIVO', label: 'Resueltos como informativos', icon: CheckCheck },
  { id: 'CONVERTIDO', label: 'Convertidos en mantenimiento', icon: Wrench },
];

export default function ReportesFallasPage() {
  const { usuario } = useAuth();
  const jefe = usuario?.rol === 'ADMINISTRADOR';
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState(nuevo);
  const [accion, setAccion] = useState(null);
  const [estado, setEstado] = useState('');
  const [tipo, setTipo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [historico, setHistorico] = useState(false);
  const enviando = useRef(false);
  const formulario = useRef(null);
  const reducirMovimiento = useReducedMotion();

  const cargar = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const [reportes, horarios, equipo, inventario] = await Promise.all([
        reporteOperarioService.listar(),
        jefe ? programacionOperadorService.listar() : programacionOperadorService.obtenerMiHorario(),
        jefe ? usuarioService.listarEquipo() : [],
        jefe ? maquinaService.listar() : [],
      ]);
      const maquinas = jefe ? inventario : await maquinaService.consultarRelacionadas(
        [horarios?.maquinaId, ...reportes.map((r) => r.maquinaId)]
      );
      setDatos({ reportes, horarios, equipo, maquinas });
    } catch (e) {
      setErrorCarga(e.message || 'No se pudieron consultar los reportes.');
    } finally {
      setCargando(false);
    }
  }, [jefe]);
  useEffect(() => { cargar(); }, [cargar]);

  const reportes = datos?.reportes ?? [];
  const maquinas = indexar(datos?.maquinas ?? []);
  const equipo = indexar(datos?.equipo ?? []);
  const asignada = jefe ? null : maquinas[datos?.horarios?.maquinaId];
  const afectados = jefe && accion?.form.maquinaId
    ? datos.horarios.filter((h) => h.maquinaId === accion.form.maquinaId) : [];
  const tecnicos = (datos?.equipo ?? []).filter((p) => p.activo && p.rol === 'TECNICO');
  const termino = busqueda.trim().toLocaleLowerCase();
  const visibles = reportes.filter((r) => (!estado || r.estado === estado) && (!tipo || r.tipo === tipo)
    && (!termino || [r.asunto, equipo[r.autorId]?.nombreCompleto, nombreMaquina(maquinas[r.maquinaId])]
      .some((valor) => valor?.toLocaleLowerCase().includes(termino))));

  async function ejecutar(operacion, mensaje, cerrar) {
    if (enviando.current) return;
    enviando.current = true;
    setGuardando(true); setError(''); setAviso('');
    try {
      await operacion();
      cerrar();
      setAviso(mensaje);
      await cargar();
    } catch (e) {
      setError(e.message || 'No se pudo completar la operación.');
    } finally {
      enviando.current = false;
      setGuardando(false);
    }
  }

  function abrir(reporte, modo) {
    setError('');
    setAccion({ reporte, modo, form: {
      maquinaId: reporte.maquinaId || '', tecnicoId: '', fechaInicio: '', titulo: reporte.asunto,
      descripcion: reporte.descripcion, prioridad: reporte.urgencia, observacion: '', confirmar: false,
    } });
  }

  function editarAccion(campo, valor) {
    setAccion((actual) => ({ ...actual, form: { ...actual.form, [campo]: valor, ...(campo !== 'confirmar' && { confirmar: false }) } }));
  }

  return <motion.section className={`failure-page${!jefe ? ' failure-page--operator' : ''}`} initial={{ opacity: 0, y: reducirMovimiento ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }}>
    <header className="failure-header">
      <div><span className="failure-eyebrow"><MessageSquare size={14} /> COMUNICACIÓN DE PLANTA</span><h1>{jefe ? 'Reportes recibidos' : 'Mis reportes'}</h1>
        <p>{jefe ? 'Revisa, clasifica y gestiona las novedades de tu equipo.' : 'Envía novedades y consulta la respuesta de tu jefe.'}</p></div>
      <div className="report-header-actions">
        {!jefe && <button className="report-primary" type="button" disabled={cargando || Boolean(errorCarga)} onClick={() => { formulario.current?.scrollIntoView({ behavior: reducirMovimiento ? 'instant' : 'smooth', block: 'start' }); formulario.current?.querySelector('input[name="tipo-novedad"]:checked')?.focus({ preventScroll: true }); }}><Plus size={16} /> Nuevo reporte</button>}
        <button type="button" className="failure-refresh" onClick={() => { if (accion) editarAccion('confirmar', false); cargar(); }} disabled={cargando || guardando}><RefreshCw size={15} className={cargando ? 'report-refreshing' : ''} /> Actualizar</button>
      </div>
    </header>
    {errorCarga && <p role="alert" className="failure-message failure-message--error"><AlertCircle size={17} />{errorCarga}</p>}
    {error && !accion && <p role="alert" className="failure-message failure-message--error"><AlertCircle size={17} />{error}</p>}
    {aviso && <p role="status" className="failure-message failure-message--success"><CheckCheck size={17} />{aviso}</p>}
    {cargando && <ReportLoading />}

    {!cargando && !errorCarga && datos && <>
      {jefe ? <div className="failure-stats reportes-stats">
        {indicadores.map(({ id, label, icon: Icon }) => <article key={id} className={`report-stat report-stat--${id.toLowerCase() || 'total'}`}>
          <span className="report-stat-icon"><Icon size={18} /></span><div><span>{label}</span><b>{id ? reportes.filter((r) => r.estado === id).length : reportes.length}</b></div>
        </article>)}
      </div> : <form className="failure-form report-new" ref={formulario} onSubmit={(e) => {
        e.preventDefault();
        const maquinaId = form.tipo === 'MAQUINARIA' ? asignada?.id : form.maquinaId || null;
        ejecutar(() => reporteOperarioService.crear({ ...form, maquinaId }), 'Reporte enviado al jefe.', () => setForm(nuevo));
      }}>
        <div className="failure-form__heading"><span><Send size={19} /></span><div><h2>¿Qué necesitas comunicar?</h2><p>Elige el tipo de novedad y cuéntale a tu jefe lo que ocurre.</p></div></div>
        <div className="failure-form__grid">
          <fieldset className="failure-form__wide reportes-tipos"><legend>Tipo de novedad</legend>
            {Object.entries(tipos).map(([id, etiqueta]) => <label key={id} className={form.tipo === id ? 'is-selected' : ''}>
              <input type="radio" name="tipo-novedad" checked={form.tipo === id} onChange={() => setForm({ ...form, tipo: id, maquinaId: '' })} />
              {id === 'MAQUINARIA' ? <Factory size={20} /> : <Info size={20} />}<span><b>{etiqueta}</b><small>{id === 'MAQUINARIA' ? 'Sobre tu máquina asignada' : 'Una comunicación para tu jefe'}</small></span>
            </label>)}
          </fieldset>
          <label>Máquina relacionada
            {form.tipo === 'MAQUINARIA' ? <span className="operator-assigned-machine"><Factory size={20}/><span><b>{asignada?.nombre || 'Sin máquina asignada'}</b><small>{asignada ? `${asignada.codigoInterno} · ${asignada.ubicacion || 'Ubicación no registrada'}` : 'Los problemas de maquinaria requieren una asignación vigente.'}</small></span></span>
              : <select value={form.maquinaId} onChange={(e) => setForm({ ...form, maquinaId: e.target.value })}>
                <option value="">Sin máquina</option>{Object.values(maquinas).map((m) => <option key={m.id} value={m.id}>{nombreMaquina(m)}</option>)}
              </select>}
          </label>
          <fieldset className="operator-urgency-options"><legend>Urgencia percibida</legend><div>{Object.entries(prioridades).map(([id,label])=><label key={id} className={`operator-urgency--${id.toLowerCase()} ${form.urgencia===id ? 'is-selected' : ''}`}><input type="radio" name="urgencia-percibida" value={id} checked={form.urgencia===id} onChange={()=>setForm({...form,urgencia:id})}/><span>{label}</span></label>)}</div><p>Indica tu percepción de la novedad; el jefe define la prioridad técnica.</p></fieldset>
          <label className="failure-form__wide">Asunto<input required maxLength={150} value={form.asunto} onChange={(e) => setForm({ ...form, asunto: e.target.value })} /></label>
          <label className="failure-form__wide">Descripción<textarea required rows={4} maxLength={4000} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></label>
          <button type="submit" disabled={guardando || (form.tipo === 'MAQUINARIA' && !asignada)}><Send size={15} /> {guardando ? 'Enviando…' : 'Enviar reporte'}</button>
        </div>
      </form>}

      <div className="report-list-title"><h2>{jefe ? 'Bandeja de novedades' : 'Tu historial'}</h2><span>{visibles.length} de {reportes.length} reportes</span></div>
      <div className={`reportes-filtros failure-form__grid ${jefe ? 'reportes-filtros--jefe' : ''}`}>
        {jefe && <label><span><Search size={14} /> Buscar</span><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Asunto, operario o máquina" /></label>}
        <label><span><ListFilter size={14} /> Estado</span><select value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option><Opciones valores={estados} /></select></label>
        <label><span><ClipboardList size={14} /> Tipo</span><select value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos los tipos</option><Opciones valores={tipos} /></select></label>
      </div>

      <div className="failure-list">
        {!visibles.length && <div className="failure-empty"><ClipboardList size={26} /><b>{reportes.length ? 'No hay coincidencias' : 'Todavía no hay novedades'}</b><span>{reportes.length ? 'Prueba con otro estado, tipo o término de búsqueda.' : 'Los reportes aparecerán aquí con su estado de revisión.'}</span></div>}
        {visibles.map((r, indice) => !jefe ? <OperatorReportCard key={r.id} reporte={r} maquina={maquinas[r.maquinaId]}/> : <motion.article className={`failure-card report-card--${r.estado.toLowerCase()}`} key={r.id} initial={{ opacity: 0, y: reducirMovimiento ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18, delay: reducirMovimiento ? 0 : Math.min(indice, 5) * .035 }}>
          <div className="report-card-icon" aria-hidden="true">{r.tipo === 'MAQUINARIA' ? <Factory size={22} /> : <Info size={22} />}</div>
          <div className="report-card-body">
          <div className="failure-card__top"><span className="failure-type">{tipos[r.tipo]}</span>
            <span className={`failure-status reportes-estado--${r.estado.toLowerCase()}`}><i />{estados[r.estado]}</span></div>
          <h3>{r.asunto}</h3>
          <p className="failure-description">{r.descripcion}</p>
          <dl className="reportes-metadatos">
            <div><dt>Referencia</dt><dd><ReportReference value={r.id} /></dd></div>
            <div><dt>Fecha de envío</dt><dd><time dateTime={r.creadoAt}>{fechaReporte(r.creadoAt)}</time></dd></div>
            {jefe && <div><dt>Operario</dt><dd>{equipo[r.autorId]?.nombreCompleto || 'Operario de la empresa'}</dd></div>}
            <div><dt>Máquina</dt><dd>{nombreMaquina(maquinas[r.maquinaId]) || (r.maquinaId ? 'Máquina vinculada' : 'Sin máquina')}</dd></div>
            <div><dt>Urgencia percibida</dt><dd className={`report-urgency report-urgency--${r.urgencia.toLowerCase()}`}>{prioridades[r.urgencia]}</dd></div>
            {r.revisadoAt && <div><dt>Revisado</dt><dd><time dateTime={r.revisadoAt}>{fechaReporte(r.revisadoAt)}</time></dd></div>}
          </dl>
          {r.observacion && <div className="failure-report-note"><MessageSquare size={16} /><p><b>Respuesta del jefe</b>{r.observacion}</p></div>}
          {r.mantenimientoId && <div className="report-maintenance"><Wrench size={15} /><span>Mantenimiento</span><ReportReference value={r.mantenimientoId} label="Referencia de mantenimiento" />{jefe && <Link to="/mantenimientos">Ver mantenimiento <ArrowUpRight size={14} /></Link>}</div>}
          {jefe && r.estado === 'PENDIENTE' && <div className="reportes-acciones">
            <button className="btn btn--primary" type="button" onClick={() => abrir(r, 'convertir')}>Generar mantenimiento</button>
            <button className="btn btn--secondary" type="button" onClick={() => abrir(r, 'resolver')}>Resolver como informativo</button>
          </div>}
          <AnimatePresence initial={false}>{accion?.reporte.id === r.id && <motion.form key={accion.modo} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reducirMovimiento ? 0 : .2 }} className="failure-form reportes-resolucion" onSubmit={(e) => {
            e.preventDefault();
            const { confirmar, observacion, ...mantenimiento } = accion.form;
            if (!confirmar) return;
            const convertir = accion.modo === 'convertir';
            ejecutar(() => convertir
              ? reporteOperarioService.convertir(r.id, { ...mantenimiento, operariosConfirmados: afectados.map((h) => h.operadorId) })
              : reporteOperarioService.resolver(r.id, observacion),
            convertir ? 'Mantenimiento generado. Los horarios laborales se conservaron.' : 'Reporte resuelto como informativo.', () => setAccion(null));
          }}>
            <h3>{accion.modo === 'convertir' ? 'Programar mantenimiento' : 'Confirmar resolución informativa'}</h3>
            <div className="failure-form__grid">
              {accion.modo === 'convertir' ? <>
                <label className="failure-form__wide">Título<input required maxLength={150} value={accion.form.titulo} onChange={(e) => editarAccion('titulo', e.target.value)} /></label>
                <label className="failure-form__wide">Descripción del trabajo<textarea required maxLength={4000} value={accion.form.descripcion} onChange={(e) => editarAccion('descripcion', e.target.value)} /></label>
                <label>Máquina<select required disabled={Boolean(r.maquinaId)} value={accion.form.maquinaId} onChange={(e) => editarAccion('maquinaId', e.target.value)}>
                  <option value="">Selecciona una máquina</option>{Object.values(maquinas).map((m) => <option key={m.id} value={m.id}>{nombreMaquina(m)}</option>)}
                </select></label>
                <label>Técnico<select required value={accion.form.tecnicoId} onChange={(e) => editarAccion('tecnicoId', e.target.value)}>
                  <option value="">Selecciona un técnico</option>{tecnicos.map((p) => <option key={p.id} value={p.id}>{p.nombreCompleto}</option>)}
                </select></label>
                <label>Fecha de inicio<input required type="date" value={accion.form.fechaInicio} onChange={(e) => editarAccion('fechaInicio', e.target.value)} /></label>
                <label>Prioridad<select value={accion.form.prioridad} onChange={(e) => editarAccion('prioridad', e.target.value)}><Opciones valores={prioridades} /></select></label>
                <div className="failure-form__wide failure-report-note">
                  <b>{nombreMaquina(maquinas[accion.form.maquinaId]) || 'Máquina por seleccionar'}</b>
                  <p>Técnico: {equipo[accion.form.tecnicoId]?.nombreCompleto || 'Por seleccionar'} · Inicio: {accion.form.fechaInicio || 'Por seleccionar'}</p>
                  <p>{maquinas[accion.form.maquinaId]?.estadoOperativo === 'FUERA_DE_SERVICIO'
                    ? 'La máquina seguirá fuera de servicio.' : 'La máquina quedará en espera de mantenimiento si está operativa.'}</p>
                  <p>{afectados.length ? 'Se liberarán estas asignaciones y se conservarán sus horarios:' : 'Sin asignaciones de maquinaria que liberar.'}</p>
                  {afectados.length > 0 && <ul>{afectados.map((h) => <li key={h.operadorId}>{equipo[h.operadorId]?.nombreCompleto || h.operadorId} · {h.horaInicio}–{h.horaFin}</li>)}</ul>}
                </div>
              </> : <label className="failure-form__wide">Respuesta opcional<textarea rows={3} maxLength={4000} value={accion.form.observacion} onChange={(e) => editarAccion('observacion', e.target.value)} /></label>}
              <label className="failure-form__wide reportes-confirmar"><input type="checkbox" required checked={accion.form.confirmar} onChange={(e) => editarAccion('confirmar', e.target.checked)} /> Confirmo esta resolución</label>
              {error && <p role="alert" className="failure-message--error failure-form__wide">{error}</p>}
              <button type="submit" disabled={guardando || !accion.form.confirmar}>{guardando ? 'Procesando…' : 'Confirmar'}</button>
              <button className="btn btn--secondary" type="button" disabled={guardando} onClick={() => setAccion(null)}>Cancelar</button>
            </div>
          </motion.form>}</AnimatePresence>
          </div>
        </motion.article>)}
      </div>
    </>}
    <div className={`reportes-historico ${historico ? 'is-open' : ''}`}>
      <button type="button" className="report-history-toggle" aria-expanded={historico} aria-controls="report-history-content" onClick={() => setHistorico((abierto) => !abierto)}>
        <span className="report-history-icon"><History size={20} /></span><span><b>Reportes anteriores</b><small>Consulta las novedades registradas en el flujo anterior.</small></span><ChevronDown size={18} />
      </button>
      <AnimatePresence initial={false}>{historico && <motion.div id="report-history-content" key="historial" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reducirMovimiento ? 0 : .22 }} className="report-history-content"><ReportesHistoricos /></motion.div>}</AnimatePresence>
    </div>
  </motion.section>;
}
