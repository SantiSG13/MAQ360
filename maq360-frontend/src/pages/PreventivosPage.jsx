import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarClock, Check, ClipboardPlus, Pause, Pencil, Play, RefreshCw, Wrench } from 'lucide-react';
import { maquinaService } from '../services/maquinaService';
import { mantenimientoPreventivoService } from '../services/mantenimientoPreventivoService';
import { usuarioService } from '../services/usuarioService';
import './PreventivosPage.css';

const hoy = () => { const date = new Date(); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const blank = () => ({ maquinaId: '', tecnicoId: '', nombre: '', instrucciones: '', intervaloDias: '30', proximaFecha: hoy() });
const diasRestantes = (fecha) => Math.ceil((new Date(`${fecha}T12:00:00`) - new Date(`${hoy()}T12:00:00`)) / 86400000);

export default function PreventivosPage() {
  const [planes, setPlanes] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [form, setForm] = useState(blank());
  const [editando, setEditando] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [p, m, e] = await Promise.all([mantenimientoPreventivoService.listar(), maquinaService.listar(), usuarioService.listarEquipo()]);
      setPlanes(p); setMaquinas(m); setEquipo(e);
    } catch (e) { setError(e.message || 'No se pudo cargar el calendario preventivo.'); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const tecnicos = equipo.filter((persona) => persona.activo && persona.rol === 'TECNICO');
  const maquinasById = useMemo(() => Object.fromEntries(maquinas.map((m) => [m.id, m])), [maquinas]);
  const tecnicosById = useMemo(() => Object.fromEntries(equipo.map((e) => [e.id, e])), [equipo]);
  const resumen = useMemo(() => ({ vencidos: planes.filter((p) => p.activo && !p.ordenActivaId && diasRestantes(p.proximaFecha) < 0).length,
    proximos: planes.filter((p) => p.activo && !p.ordenActivaId && diasRestantes(p.proximaFecha) >= 0 && diasRestantes(p.proximaFecha) <= 30).length,
    enCurso: planes.filter((p) => p.ordenActivaId).length }), [planes]);

  const guardar = async (event) => {
    event.preventDefault(); setGuardando(true); setError(''); setAviso('');
    try {
      const data = { ...form, intervaloDias: Number(form.intervaloDias) };
      if (editando) await mantenimientoPreventivoService.actualizar(editando, data);
      else await mantenimientoPreventivoService.crear(data);
      setForm(blank()); setEditando(null); setAviso(editando ? 'Plan preventivo actualizado.' : 'Plan preventivo creado.'); await cargar();
    } catch (e) { setError(e.message || 'No se pudo guardar el plan.'); }
    finally { setGuardando(false); }
  };

  const editar = (plan) => { setEditando(plan.id); setForm({ maquinaId: plan.maquinaId, tecnicoId: plan.tecnicoId, nombre: plan.nombre,
    instrucciones: plan.instrucciones, intervaloDias: String(plan.intervaloDias), proximaFecha: plan.proximaFecha }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const ejecutar = async (accion, mensaje) => {
    setGuardando(true); setError(''); setAviso('');
    try { await accion(); setAviso(mensaje); await cargar(); }
    catch (e) { setError(e.message || 'No se pudo completar la acción.'); }
    finally { setGuardando(false); }
  };

  return <section className="preventive-page">
    <header className="preventive-heading"><div><span className="preventive-eyebrow">PLANIFICACIÓN DE PLANTA</span><h1>Mantenimiento preventivo</h1><p>Programa revisiones periódicas y convierte cada ciclo en una orden asignada al técnico.</p></div><button type="button" onClick={cargar}><RefreshCw size={15} /> Actualizar</button></header>
    {error && <p className="preventive-message preventive-message--error" role="alert"><AlertTriangle size={16} />{error}</p>}
    {aviso && <p className="preventive-message preventive-message--success" role="status"><Check size={16} />{aviso}</p>}
    <div className="preventive-summary"><article className="is-late"><span>VENCIDOS</span><strong>{resumen.vencidos}</strong><small>Sin orden generada</small></article><article><span>PRÓXIMOS 30 DÍAS</span><strong>{resumen.proximos}</strong><small>Requieren programación</small></article><article className="is-progress"><span>ÓRDENES ABIERTAS</span><strong>{resumen.enCurso}</strong><small>En manos del técnico</small></article></div>

    <form className="preventive-form" onSubmit={guardar}>
      <div className="preventive-form__heading"><span><CalendarClock size={18} /></span><div><h2>{editando ? 'Editar plan' : 'Programar mantenimiento'}</h2><p>Define periodicidad, responsable e instrucciones de ejecución.</p></div></div>
      <div className="preventive-form__grid">
        <label>Máquina<select required value={form.maquinaId} onChange={(e) => setForm({ ...form, maquinaId: e.target.value })}><option value="">Selecciona un activo</option>{maquinas.map((m) => <option key={m.id} value={m.id}>{m.codigoInterno} · {m.nombre}</option>)}</select></label>
        <label>Técnico responsable<select required value={form.tecnicoId} onChange={(e) => setForm({ ...form, tecnicoId: e.target.value })}><option value="">Selecciona un técnico</option>{tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombreCompleto}</option>)}</select></label>
        <label>Nombre del plan<input required maxLength="150" placeholder="Ej. Lubricación y revisión trimestral" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label>
        <label>Repetir cada (días)<input required type="number" min="1" max="3650" value={form.intervaloDias} onChange={(e) => setForm({ ...form, intervaloDias: e.target.value })} /></label>
        <label className="preventive-form__wide">Instrucciones<textarea required rows="3" maxLength="4000" placeholder="Puntos de inspección, lubricantes, tolerancias y seguridad." value={form.instrucciones} onChange={(e) => setForm({ ...form, instrucciones: e.target.value })} /></label>
        <label>Próxima fecha<input required type="date" value={form.proximaFecha} onChange={(e) => setForm({ ...form, proximaFecha: e.target.value })} /></label>
        <div className="preventive-form__actions"><button className="preventive-submit" disabled={guardando || !tecnicos.length || !maquinas.length}><ClipboardPlus size={15} />{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear plan'}</button>{editando && <button type="button" onClick={() => { setEditando(null); setForm(blank()); }}>Cancelar edición</button>}</div>
      </div>
      {!tecnicos.length && <p className="preventive-hint">Primero debes aprobar o crear un técnico activo en Equipo.</p>}
    </form>

    <div className="preventive-list-heading"><div><span className="preventive-eyebrow">CALENDARIO Y ALERTAS</span><h2>Planes de la empresa</h2></div><span>{planes.length} plan{planes.length === 1 ? '' : 'es'}</span></div>
    {cargando ? <div className="preventive-empty">Cargando calendario…</div> : !planes.length ? <div className="preventive-empty"><CalendarClock size={24} /><b>Sin mantenimientos programados</b><span>Crea el primer plan para que los próximos servicios no dependan de recordatorios manuales.</span></div> : <div className="preventive-list">{planes.map((plan) => {
      const maquina=maquinasById[plan.maquinaId]; const tecnico=tecnicosById[plan.tecnicoId]; const delta=diasRestantes(plan.proximaFecha);
      const clase=plan.ordenActivaId?'is-open':!plan.activo?'is-paused':delta<0?'is-overdue':delta<=30?'is-soon':'is-scheduled';
      const texto=plan.ordenActivaId?'Orden en curso':!plan.activo?'Pausado':delta<0?`${Math.abs(delta)} días vencido`:delta===0?'Programado para hoy':delta<=30?`En ${delta} días`:'Programado';
      return <article className={`preventive-card ${clase}`} key={plan.id}>
        <div className="preventive-card__top"><span className={`preventive-status ${clase}`}>{plan.ordenActivaId?<Wrench size={13}/>:plan.activo?<CalendarClock size={13}/>:<Pause size={13}/>} {texto}</span><span>Cada {plan.intervaloDias} días</span></div>
        <h3>{plan.nombre}</h3><p>{maquina?`${maquina.codigoInterno} · ${maquina.nombre}`:'Activo no disponible'}</p><div className="preventive-card__info"><span><b>Próximo servicio</b>{plan.proximaFecha}</span><span><b>Técnico</b>{tecnico?.nombreCompleto || 'Sin responsable'}</span><span><b>Último servicio</b>{plan.ultimoMantenimientoAt ? new Date(plan.ultimoMantenimientoAt).toLocaleDateString('es-CO') : 'Aún no realizado'}</span></div>
        {plan.ordenActivaId && <p className="preventive-order-note">La fecha avanzará automáticamente cuando el jefe apruebe el trabajo.</p>}
        <div className="preventive-card__actions">{plan.activo && !plan.ordenActivaId && <button className="preventive-card__primary" type="button" onClick={() => ejecutar(() => mantenimientoPreventivoService.generarOrden(plan.id), 'Orden creada y enviada al técnico.')} disabled={guardando}><Wrench size={14}/> Crear orden <ArrowRight size={14}/></button>}{plan.ordenActivaId && <Link to="/mantenimientos">Seguimiento técnico <ArrowRight size={14}/></Link>}{!plan.ordenActivaId && <button type="button" onClick={() => editar(plan)} disabled={guardando}><Pencil size={14}/> Editar</button>}<button type="button" onClick={() => ejecutar(() => mantenimientoPreventivoService.cambiarActivo(plan.id,!plan.activo), plan.activo?'Plan pausado.':'Plan reactivado.')} disabled={guardando || Boolean(plan.ordenActivaId)}>{plan.activo?<><Pause size={14}/> Pausar</>:<><Play size={14}/> Activar</>}</button></div>
      </article>;
    })}</div>}
  </section>;
}
