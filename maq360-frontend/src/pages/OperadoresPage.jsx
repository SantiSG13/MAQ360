import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CalendarDays, Check, Clock3, Factory, Filter, Pencil, RefreshCw, Search, UsersRound, X } from 'lucide-react';
import { usuarioService } from '../services/usuarioService';
import { maquinaService } from '../services/maquinaService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import './OperadoresPage.css';

const emptyForm = { maquinaId: '', turno: 'MAÑANA', horaInicio: '06:00', horaFin: '14:00', diasSemana: 'Lunes a viernes', area: '', observaciones: '' };

export default function OperadoresPage() {
  const [operadores, setOperadores] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [programaciones, setProgramaciones] = useState({});
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('TODOS');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [equipo, listaMaquinas, listaProgramaciones] = await Promise.all([
        usuarioService.listarEquipo(), maquinaService.listar(), programacionOperadorService.listar(),
      ]);
      setOperadores(equipo.filter((p) => p.rol === 'OPERARIO'));
      setMaquinas(listaMaquinas);
      setProgramaciones(Object.fromEntries(listaProgramaciones.map((p) => [p.operadorId, p])));
    } catch (e) { setError(e.message || 'No se pudo cargar la programación de operadores.'); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const maquinasPorId = useMemo(() => Object.fromEntries(maquinas.map((m) => [m.id, m])), [maquinas]);
  const visibles = useMemo(() => operadores.filter((p) => {
    const q = busqueda.trim().toLocaleLowerCase();
    const matchesQuery = !q || `${p.nombreCompleto} ${p.email} ${programaciones[p.id]?.area || ''}`.toLocaleLowerCase().includes(q);
    const matchesFilter = filtro === 'TODOS' || (filtro === 'ACTIVOS' && p.activo) || (filtro === 'INACTIVOS' && !p.activo) || (filtro === 'SIN_ASIGNAR' && !programaciones[p.id]?.maquinaId);
    return matchesQuery && matchesFilter;
  }), [operadores, busqueda, filtro, programaciones]);
  const activos = operadores.filter((p) => p.activo).length;
  const asignados = operadores.filter((p) => programaciones[p.id]?.maquinaId).length;

  const abrirEdicion = (operador) => {
    setModal(operador);
    setForm({ ...emptyForm, ...(programaciones[operador.id] || {}) , maquinaId: programaciones[operador.id]?.maquinaId || '' });
    setError(''); setAviso('');
  };
  const guardar = async (event) => {
    event.preventDefault(); setGuardando(true); setError(''); setAviso('');
    try {
      const saved = await programacionOperadorService.guardar(modal.id, { ...form, maquinaId: form.maquinaId || null });
      setProgramaciones((prev) => ({ ...prev, [modal.id]: saved }));
      setAviso(`Programación de ${modal.nombreCompleto} guardada.`); setModal(null);
    } catch (e) { setError(e.message || 'No se pudo guardar la programación.'); }
    finally { setGuardando(false); }
  };

  return <section className="operators-page">
    <header className="operators-header"><div><span className="operators-eyebrow">COORDINACIÓN DE PLANTA</span><h1>Operadores</h1><p>Organiza responsables, máquinas y turnos en un solo lugar.</p></div><button type="button" className="operators-refresh" onClick={cargar}><RefreshCw size={15}/> Actualizar</button></header>
    {error && <p className="operators-message operators-message--error" role="alert"><AlertTriangle size={16}/>{error}</p>}
    {aviso && <p className="operators-message operators-message--success" role="status"><Check size={16}/>{aviso}</p>}

    <div className="operators-stats"><article><span className="operators-stat-icon"><UsersRound size={18}/></span><div><b>{operadores.length}</b><span>Operadores registrados</span></div></article><article><span className="operators-stat-icon operators-stat-icon--green"><Activity size={18}/></span><div><b>{activos}</b><span>Activos</span></div></article><article><span className="operators-stat-icon operators-stat-icon--amber"><Factory size={18}/></span><div><b>{asignados}<small> / {operadores.length}</small></b><span>Con máquina asignada</span></div></article></div>

    <div className="operators-toolbar"><div className="operators-search"><Search size={16}/><input aria-label="Buscar operador" placeholder="Buscar por nombre, correo o área" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}/></div><label className="operators-filter"><Filter size={14}/><select aria-label="Filtrar operadores" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="TODOS">Todos</option><option value="ACTIVOS">Activos</option><option value="INACTIVOS">Inactivos</option><option value="SIN_ASIGNAR">Sin máquina</option></select></label></div>

    {cargando ? <div className="operators-empty">Cargando operadores…</div> : !visibles.length ? <div className="operators-empty"><UsersRound size={24}/><b>{operadores.length ? 'No hay coincidencias' : 'Aún no hay operadores'}</b><span>{operadores.length ? 'Prueba cambiando la búsqueda o el filtro.' : 'Cuando agregues operarios en Equipo, aparecerán aquí para programarlos.'}</span></div> : <div className="operators-table-wrap"><table className="operators-table"><thead><tr><th>Operador</th><th>Máquina / área</th><th>Turno y horario</th><th>Días</th><th>Estado</th><th></th></tr></thead><tbody>{visibles.map((persona) => {
      const p = programaciones[persona.id]; const maquina = p?.maquinaId ? maquinasPorId[p.maquinaId] : null;
      return <tr key={persona.id}><td><div className="operators-person"><span className="operators-avatar">{persona.nombreCompleto.split(/\s+/).slice(0,2).map((n) => n[0]).join('').toUpperCase()}</span><span><b>{persona.nombreCompleto}</b><small>{persona.email}</small></span></div></td><td><div className="operators-machine">{maquina ? <><b>{maquina.codigoInterno} · {maquina.nombre}</b><small>{p?.area || maquina.ubicacion}</small></> : <><b className="operators-muted">Sin máquina asignada</b><small>{p?.area || 'Área sin definir'}</small></>}</div></td><td>{p ? <div className="operators-schedule"><b>{p.turno}</b><span><Clock3 size={13}/>{p.horaInicio}–{p.horaFin}</span></div> : <span className="operators-unset">Sin programar</span>}</td><td><span className="operators-days">{p?.diasSemana || '—'}</span></td><td><span className={`operators-status ${persona.activo ? 'operators-status--active' : 'operators-status--inactive'}`}><i/>{persona.activo ? 'Activo' : 'Inactivo'}</span></td><td><button type="button" className="operators-edit" onClick={() => abrirEdicion(persona)}><Pencil size={14}/><span>{p ? 'Editar' : 'Programar'}</span></button></td></tr>;
    })}</tbody></table></div>}

    {modal && <div className="operators-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !guardando) setModal(null); }}><form className="operators-modal" onSubmit={guardar}>
      <header><span className="operators-modal-icon"><CalendarDays size={19}/></span><div><span className="operators-eyebrow">PROGRAMACIÓN DE OPERADOR</span><h2>{modal.nombreCompleto}</h2><p>{modal.email}</p></div><button type="button" className="operators-close" onClick={() => setModal(null)} aria-label="Cerrar"><X size={19}/></button></header>
      <div className="operators-form-grid"><label>Máquina asignada<select value={form.maquinaId} onChange={(e) => setForm({...form, maquinaId:e.target.value})}><option value="">Sin máquina fija</option>{maquinas.map((m) => <option key={m.id} value={m.id}>{m.codigoInterno} · {m.nombre}</option>)}</select></label><label>Turno<select value={form.turno} onChange={(e) => setForm({...form, turno:e.target.value})}><option>MAÑANA</option><option>TARDE</option><option>NOCHE</option><option>ROTATIVO</option><option>PERSONALIZADO</option></select></label><label>Hora de inicio<input required type="time" value={form.horaInicio} onChange={(e) => setForm({...form, horaInicio:e.target.value})}/></label><label>Hora de fin<input required type="time" value={form.horaFin} onChange={(e) => setForm({...form, horaFin:e.target.value})}/></label><label className="operators-field-wide">Días laborables<input required maxLength="100" value={form.diasSemana} onChange={(e) => setForm({...form, diasSemana:e.target.value})} placeholder="Lunes a viernes"/></label><label className="operators-field-wide">Área o línea de producción<input maxLength="120" value={form.area} onChange={(e) => setForm({...form, area:e.target.value})} placeholder="Ej. Línea de empaque"/></label><label className="operators-field-wide">Indicaciones para el turno<textarea rows="3" maxLength="1000" value={form.observaciones} onChange={(e) => setForm({...form, observaciones:e.target.value})} placeholder="Responsabilidades, equipo de seguridad o notas de relevo"/></label></div>
      <footer><button type="button" className="operators-cancel" onClick={() => setModal(null)} disabled={guardando}>Cancelar</button><button type="submit" className="operators-save" disabled={guardando}><Check size={15}/>{guardando ? 'Guardando…' : 'Guardar programación'}</button></footer>
    </form></div>}
  </section>;
}
