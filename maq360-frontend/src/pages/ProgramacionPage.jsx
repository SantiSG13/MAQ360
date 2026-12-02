import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CalendarDays, Check, Clock3, Factory, Pencil, RefreshCw, Search, UsersRound, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usuarioService } from '../services/usuarioService';
import { maquinaService } from '../services/maquinaService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import './ProgramacionPage.css';

const turnos = ['MAÑANA', 'TARDE', 'NOCHE', 'ROTATIVO', 'PERSONALIZADO'];

export default function ProgramacionPage() {
  const [personal, setPersonal] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [programaciones, setProgramaciones] = useState([]);
  const [filtroTurno, setFiltroTurno] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({ maquinaId: '', turno: 'MAÑANA', horaInicio: '06:00', horaFin: '14:00', diasSemana: 'Lunes a viernes', area: '', observaciones: '' });

  const cargar = async () => {
    setCargando(true); setError('');
    try {
      const [equipo, listaMaquinas, listaProgramaciones] = await Promise.all([
        usuarioService.listarEquipo(), maquinaService.listar(), programacionOperadorService.listar(),
      ]);
      const operarios = equipo.filter((p) => p.rol === 'OPERARIO');
      setPersonal(operarios);
      setMaquinas(listaMaquinas);
      setProgramaciones(listaProgramaciones.filter((p) => operarios.some((o) => o.id === p.operadorId)));
    } catch (e) { setError(e.message || 'No se pudo cargar la programación.'); }
    finally { setCargando(false); }
  };
  useEffect(() => { cargar(); }, []);

  const porOperador = useMemo(() => Object.fromEntries(personal.map((o) => [o.id, o])), [personal]);
  const porMaquina = useMemo(() => Object.fromEntries(maquinas.map((m) => [m.id, m])), [maquinas]);
  const porProgramacion = useMemo(() => Object.fromEntries(programaciones.map((p) => [p.operadorId, p])), [programaciones]);
  const visibles = useMemo(() => personal.filter((operador) => {
    const p = porProgramacion[operador.id];
    const q = busqueda.trim().toLocaleLowerCase();
    const texto = `${operador.nombreCompleto} ${operador.email} ${p?.area || ''} ${porMaquina[p?.maquinaId]?.nombre || ''} ${porMaquina[p?.maquinaId]?.codigoInterno || ''}`.toLocaleLowerCase();
    return (filtroTurno === 'TODOS' || p?.turno === filtroTurno) && (!q || texto.includes(q));
  }), [personal, porProgramacion, porMaquina, filtroTurno, busqueda]);
  const totalProgramados = programaciones.filter((p) => porOperador[p.operadorId]?.activo).length;
  const maquinasAsignadas = new Set(programaciones.filter((p) => p.maquinaId).map((p) => p.maquinaId)).size;

  const abrirEdicion = (colaborador) => {
    const p = porProgramacion[colaborador.id];
    setEditando(colaborador);
    setForm({ maquinaId: p?.maquinaId || '', turno: p?.turno || 'MAÑANA', horaInicio: p?.horaInicio || '06:00', horaFin: p?.horaFin || '14:00', diasSemana: p?.diasSemana || 'Lunes a viernes', area: p?.area || '', observaciones: p?.observaciones || '' });
  };
  const guardar = async (event) => {
    event.preventDefault(); setGuardando(true); setError('');
    try {
      const guardado = await programacionOperadorService.guardar(editando.id, { ...form, maquinaId: form.maquinaId || null });
      setProgramaciones((actuales) => [...actuales.filter((p) => p.operadorId !== guardado.operadorId), guardado]);
      setEditando(null);
    } catch (e) { setError(e.message || 'No se pudo guardar el turno.'); }
    finally { setGuardando(false); }
  };

  return <section className="schedule-page">
    <header className="schedule-header"><div><span className="schedule-eyebrow"><CalendarDays size={14}/> COORDINACIÓN DE PLANTA</span><h1>Horarios de operadores</h1><p>Asigna a cada operario su turno, horario, días laborables y máquina.</p></div><button type="button" onClick={cargar} className="schedule-refresh"><RefreshCw size={15}/> Actualizar</button></header>
    {error && <p className="schedule-message"><AlertTriangle size={16}/>{error}</p>}
    <div className="schedule-summary"><article><span><UsersRound size={17}/></span><b>{personal.length}</b><small>Operadores</small></article><article><span className="schedule-summary__green"><Activity size={17}/></span><b>{totalProgramados}</b><small>Programados activos</small></article><article><span className="schedule-summary__amber"><Factory size={17}/></span><b>{maquinasAsignadas}</b><small>Máquinas asignadas</small></article></div>
    <div className="schedule-turns"><div className="schedule-turns__title"><span className="schedule-eyebrow">DISTRIBUCIÓN POR TURNO</span><Link to="/tareas">Administrar operadores <span>→</span></Link></div><div className="schedule-turns__grid">{turnos.slice(0,3).map((turno) => <button key={turno} type="button" className={`schedule-turn ${filtroTurno === turno ? 'schedule-turn--active' : ''}`} onClick={() => setFiltroTurno(filtroTurno === turno ? 'TODOS' : turno)}><span>{turno}</span><b>{programaciones.filter((p) => p.turno === turno).length}</b><small>programados <Clock3 size={12}/></small></button>)}</div></div>
    <section className="schedule-roster"><header><div><span className="schedule-eyebrow">VISTA DE PLANTA</span><h2>Programación de operadores</h2><p>Horarios y máquinas asignadas a los operarios.</p></div><label className="schedule-search"><Search size={15}/><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar operador, máquina o área"/></label></header>
      {cargando ? <div className="schedule-empty">Cargando horarios…</div> : error ? <div className="schedule-empty">No se pudo cargar la programación.</div> : !visibles.length ? <div className="schedule-empty"><CalendarDays size={23}/><b>{personal.length ? 'No hay coincidencias' : 'Todavía no hay operadores registrados'}</b><span>{personal.length ? 'Ajusta la búsqueda o selecciona otro turno.' : 'Agrega operarios en Equipo para poder programarlos.'}</span></div> : <div className="schedule-table-wrap"><table className="schedule-table"><thead><tr><th>Operador</th><th>Turno</th><th>Horario</th><th>Días laborables</th><th>Máquina en uso</th><th>Área</th><th>Estado</th><th>Programar</th></tr></thead><tbody>{visibles.map((op) => { const p = porProgramacion[op.id]; const maquina = p?.maquinaId ? porMaquina[p.maquinaId] : null; return <tr key={op.id}><td><div className="schedule-person"><span>{op.nombreCompleto.split(/\s+/).slice(0,2).map((n) => n[0]).join('').toUpperCase()}</span><div><b>{op.nombreCompleto}</b><small>Operario · {op.email}</small></div></div></td><td>{p ? <span className={`schedule-shift schedule-shift--${p.turno.toLowerCase()}`}>{p.turno}</span> : <span className="schedule-unset">Sin programar</span>}</td><td>{p ? <span className="schedule-hours"><Clock3 size={14}/>{p.horaInicio} – {p.horaFin}</span> : '—'}</td><td>{p?.diasSemana || '—'}</td><td><div className="schedule-machine"><Factory size={14}/><span><b>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'Sin máquina fija'}</b><small>{maquina?.ubicacion || p?.area || 'Asignación pendiente'}</small></span></div></td><td>{p?.area || '—'}</td><td><span className={`schedule-state ${op.activo ? '' : 'schedule-state--off'}`}><i/>{op.activo ? 'Activo' : 'Inactivo'}</span></td><td><button type="button" className="schedule-edit" onClick={() => abrirEdicion(op)} aria-label={`${p ? 'Editar' : 'Asignar'} horario de ${op.nombreCompleto}`}><Pencil size={14}/><span>{p ? 'Editar' : 'Asignar'}</span></button></td></tr>; })}</tbody></table></div>}
    </section>
    {editando && <div className="schedule-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !guardando) setEditando(null); }}><form className="schedule-modal" onSubmit={guardar}><header><span><CalendarDays size={18}/></span><div><small>PROGRAMACIÓN DE OPERADOR</small><h2>{editando.nombreCompleto}</h2></div><button type="button" onClick={() => setEditando(null)} aria-label="Cerrar"><X size={18}/></button></header><div className="schedule-form-grid"><label>Máquina<select value={form.maquinaId} onChange={(e) => setForm({...form, maquinaId:e.target.value})}><option value="">Sin máquina fija</option>{maquinas.map((m) => <option key={m.id} value={m.id}>{m.codigoInterno} · {m.nombre}</option>)}</select></label><label>Turno<select value={form.turno} onChange={(e) => setForm({...form, turno:e.target.value})}><option>MAÑANA</option><option>TARDE</option><option>NOCHE</option><option>ROTATIVO</option><option>PERSONALIZADO</option></select></label><label>Hora de inicio<input required type="time" value={form.horaInicio} onChange={(e) => setForm({...form, horaInicio:e.target.value})}/></label><label>Hora de fin<input required type="time" value={form.horaFin} onChange={(e) => setForm({...form, horaFin:e.target.value})}/></label><label className="schedule-form-wide">Días laborables<input required maxLength="100" value={form.diasSemana} onChange={(e) => setForm({...form, diasSemana:e.target.value})}/></label><label className="schedule-form-wide">Área<input maxLength="120" value={form.area} onChange={(e) => setForm({...form, area:e.target.value})} placeholder="Área o línea de producción"/></label><label className="schedule-form-wide">Indicaciones<textarea rows="3" maxLength="1000" value={form.observaciones} onChange={(e) => setForm({...form, observaciones:e.target.value})} placeholder="Instrucciones para el turno"/></label></div><footer><button type="button" onClick={() => setEditando(null)} disabled={guardando}>Cancelar</button><button type="submit" disabled={guardando}><Check size={14}/>{guardando ? 'Guardando…' : 'Guardar horario'}</button></footer></form></div>}
  </section>;
}
