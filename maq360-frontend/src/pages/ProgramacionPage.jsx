import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, CalendarDays, Check, Clock3, Factory, Pencil, RefreshCw, Search, UsersRound, X, Sunrise, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usuarioService } from '../services/usuarioService';
import { maquinaService } from '../services/maquinaService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import './ProgramacionPage.css';
import './ProgramacionValidation.css';
import ShiftPlanner, { ShiftPreview } from '../components/ShiftPlanner';
import './ProgramacionPlanner.css';

const turnos = ['MAÑANA', 'TARDE', 'NOCHE', 'ROTATIVO', 'PERSONALIZADO'];
const diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const presetsTurno = { MAÑANA: { horaInicio: '06:00', horaFin: '14:00' }, TARDE: { horaInicio: '14:00', horaFin: '22:00' }, NOCHE: { horaInicio: '22:00', horaFin: '06:00' } };

function obtenerHorasTurno(turno, horaInicio, horaFin) {
  const preset = presetsTurno[turno];
  if (!preset) return { horaInicio: horaInicio || '06:00', horaFin: horaFin || '14:00' };
  const coincideConPreset = Object.values(presetsTurno).some((horas) =>
    horas.horaInicio === horaInicio && horas.horaFin === horaFin);
  const horasSonDeOtroTurno = coincideConPreset &&
    (horaInicio !== preset.horaInicio || horaFin !== preset.horaFin);
  return !horaInicio || !horaFin || horasSonDeOtroTurno
    ? preset
    : { horaInicio, horaFin };
}

function obtenerDias(texto = '') {
  const limpio = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/todos|diario|cada dia/.test(limpio)) return new Set([0, 1, 2, 3, 4, 5, 6]);
  const nombres = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
  const seleccionados = new Set();
  const rangos = [...limpio.matchAll(/(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*(?:a|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)/g)];
  for (const rango of rangos) {
    let dia = nombres.indexOf(rango[1]); const fin = nombres.indexOf(rango[2]);
    while (true) { seleccionados.add(dia); if (dia === fin) break; dia = (dia + 1) % 7; }
  }
  const resto = limpio.replace(/(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*(?:a|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)/g, ' ');
  nombres.forEach((nombre, indice) => { if (new RegExp(`\\b${nombre}\\b`).test(resto)) seleccionados.add(indice); });
  return seleccionados;
}

function intervalosSemanales(programacion) {
  const dias = obtenerDias(programacion.diasSemana);
  const inicio = Number(programacion.horaInicio?.slice(0, 2)) * 60 + Number(programacion.horaInicio?.slice(3, 5));
  const fin = Number(programacion.horaFin?.slice(0, 2)) * 60 + Number(programacion.horaFin?.slice(3, 5));
  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || inicio === fin) return [];
  const minutoSemana = 7 * 24 * 60; const resultado = [];
  for (const dia of dias) {
    const desde = dia * 1440 + inicio; const hasta = desde + ((fin - inicio + 1440) % 1440);
    if (hasta <= minutoSemana) resultado.push([desde, hasta]);
    else { resultado.push([desde, minutoSemana]); resultado.push([0, hasta - minutoSemana]); }
  }
  return resultado;
}

function horariosSeCruzan(a, b) {
  const intervalosA = intervalosSemanales(a); const intervalosB = intervalosSemanales(b);
  return intervalosA.some(([aInicio, aFin]) => intervalosB
    .some(([bInicio, bFin]) => Math.max(aInicio, bInicio) < Math.min(aFin, bFin)));
}

export default function ProgramacionPage() {
  const [vista, setVista] = useState('horarios');
  const [diaSeleccionado, setDiaSeleccionado] = useState(() => diasSemana.findIndex(dia=>dia.toLocaleLowerCase('es')===new Intl.DateTimeFormat('es-CO',{weekday:'long',timeZone:'America/Bogota'}).format(new Date())));
  const formularioRef = useRef(null);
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

  useEffect(() => {
    if (!editando) return;
    const previous = document.activeElement;
    const modal = formularioRef.current;
    modal?.querySelector('button[aria-label="Cerrar"]')?.focus();
    const keyboard = event => {
      if (event.key === 'Escape' && modal?.getAttribute('aria-busy') !== 'true') { event.preventDefault(); setEditando(null); }
      if (event.key === 'Tab') {
        const elements = [...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')];
        const first = elements[0]; const last = elements[elements.length-1];
        if (event.shiftKey && document.activeElement===first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement===last) { event.preventDefault(); first?.focus(); }
      }
    };
    modal?.addEventListener('keydown',keyboard);
    return () => { modal?.removeEventListener('keydown',keyboard); if (previous?.isConnected) previous.focus(); };
  },[editando]);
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
  const programacionesActivas = useMemo(() => programaciones.filter((p) => porOperador[p.operadorId]?.activo), [programaciones, porOperador]);
  const totalProgramados = programacionesActivas.length;
  const pendientesAsignar = programacionesActivas.filter((p) => !p.maquinaId).length;
  const maquinasAsignadas = new Set(programacionesActivas.filter((p) => p.maquinaId).map((p) => p.maquinaId)).size;
  const conflictoMaquina = useMemo(() => {
    if (!editando || !form.maquinaId || !form.horaInicio || !form.horaFin || !obtenerDias(form.diasSemana).size) return '';
    const otra = programacionesActivas.find((p) => p.operadorId !== editando.id && p.maquinaId === form.maquinaId && horariosSeCruzan(form, p));
    return otra ? `Esta máquina ya se cruza con el horario de ${porOperador[otra.operadorId]?.nombreCompleto || 'otro operador'}. Elige otra máquina, turno u otros días.` : '';
  }, [editando, form, programacionesActivas, porOperador]);

  const abrirEdicion = (colaborador) => {
    const p = porProgramacion[colaborador.id];
    const turno = p?.turno || 'MAÑANA';
    setError('');
    setEditando(colaborador);
    setForm({ maquinaId: p?.maquinaId || '', turno, ...obtenerHorasTurno(turno, p?.horaInicio, p?.horaFin), diasSemana: p?.diasSemana || 'Lunes a viernes', area: p?.area || '', observaciones: p?.observaciones || '' });
  };
  const cambiarTurno = (turno) => {
    setError('');
    setForm((actual) => ({ ...actual, turno, ...(presetsTurno[turno] || {}) }));
  };
  const guardar = async (event) => {
    event.preventDefault(); setError('');
    if (!obtenerDias(form.diasSemana).size) { setError('Selecciona al menos un día laborable.'); return; }
    if (form.horaInicio === form.horaFin) { setError('La hora de inicio y fin no pueden ser iguales.'); return; }
    if (conflictoMaquina) { setError(conflictoMaquina); return; }
    setGuardando(true);
    try {
      const guardado = await programacionOperadorService.guardar(editando.id, { ...form, maquinaId: form.maquinaId || null });
      setProgramaciones((actuales) => [...actuales.filter((p) => p.operadorId !== guardado.operadorId), guardado]);
      setEditando(null);
    } catch (e) { setError(e.message || 'No se pudo guardar el turno.'); }
    finally { setGuardando(false); }
  };

  const intervalosVistaPrevia = intervalosSemanales({...form,diasSemana:'Lunes'});
  const diasSeleccionados = obtenerDias(form.diasSemana);
  const iconosTurno = { 'MAÑANA':Sunrise, TARDE:Sun, NOCHE:Moon, ROTATIVO:Clock3, PERSONALIZADO:CalendarDays };
  const etiquetasTurno = { 'MAÑANA':'Mañana', TARDE:'Tarde', NOCHE:'Noche', ROTATIVO:'Rotativo', PERSONALIZADO:'Personalizado' };
  return <section className="schedule-page schedule-page--planner">
    <header className="schedule-header"><div><span className="schedule-eyebrow"><CalendarDays size={14}/>COORDINACIÓN DE PLANTA</span><h1>Programación de operarios</h1><p>Organiza los turnos y las asignaciones de maquinaria.</p></div><button type="button" onClick={cargar} className="schedule-refresh"><RefreshCw size={15}/>Actualizar</button></header>
    {error && <p className="schedule-message" role="alert"><AlertTriangle size={16}/>{error}</p>}
    <div className="schedule-summary"><article><span><UsersRound size={17}/></span><b>{cargando || error ? '—' : personal.length}</b><small>Operarios</small></article><article><span className="schedule-summary__green"><Activity size={17}/></span><b>{cargando || error ? '—' : totalProgramados}</b><small>Programados activos</small></article><article><span className="schedule-summary__amber"><Factory size={17}/></span><b>{cargando || error ? '—' : maquinasAsignadas}</b><small>Máquinas asignadas</small></article></div>
    {!cargando && !error && pendientesAsignar>0 && <p className="planner-note">{pendientesAsignar} operarios con horario conservado y máquina pendiente de asignación.</p>}
    <section className="schedule-roster"><header><div><h2>Planificador de turnos</h2><p>Programación semanal recurrente · hora de Bogotá</p></div><div className="planner-views" role="group" aria-label="Presentación de la programación"><button type="button" aria-pressed={vista==='horarios'} onClick={()=>setVista('horarios')}>Horarios</button><button type="button" aria-pressed={vista==='lista'} onClick={()=>setVista('lista')}>Lista</button></div></header>
      <div className="planner-filters"><label className="schedule-search"><Search size={15}/><input aria-label="Buscar operador, máquina o área" value={busqueda} onChange={event=>setBusqueda(event.target.value)} placeholder="Buscar operador, máquina o área"/></label><label>Turno<select value={filtroTurno} onChange={event=>setFiltroTurno(event.target.value)}><option value="TODOS">Todos los turnos</option>{turnos.map(turno=><option key={turno} value={turno}>{etiquetasTurno[turno]}</option>)}</select></label><Link to="/tareas">Directorio de operadores →</Link></div>
      <div className="planner-distribution" aria-label="Distribución de programaciones activas">{turnos.slice(0,3).map(turno=>{const Icon=iconosTurno[turno];return <button type="button" key={turno} className={'shift-color--'+turno.toLowerCase()} aria-pressed={filtroTurno===turno} onClick={()=>setFiltroTurno(filtroTurno===turno ? 'TODOS' : turno)}><Icon size={14}/>{etiquetasTurno[turno]}<b>{cargando || error ? '—' : programacionesActivas.filter(item=>item.turno===turno).length}</b></button>;})}</div>
      {vista==='horarios' && <div className="planner-days" role="group" aria-label="Día de la semana recurrente">{diasSemana.map((dia,index)=><button type="button" key={dia} aria-pressed={diaSeleccionado===index} onClick={()=>setDiaSeleccionado(index)}><span>{dia.slice(0,3)}</span><b>{dia}</b></button>)}</div>}
      {cargando ? <div className="schedule-empty" role="status">Cargando horarios…</div> : error ? <div className="schedule-empty">No se pudo cargar la programación.</div> : !visibles.length ? <div className="schedule-empty"><CalendarDays size={23}/><b>{personal.length ? 'No hay coincidencias' : 'Todavía no hay operadores registrados'}</b><span>{personal.length ? 'Ajusta la búsqueda o selecciona otro turno.' : 'Agrega operarios en Equipo para poder programarlos.'}</span></div> : vista==='horarios' ? <ShiftPlanner operadores={visibles} porProgramacion={porProgramacion} porMaquina={porMaquina} day={diaSeleccionado} intervalos={intervalosSemanales} onEdit={abrirEdicion}/> : <div className="schedule-table-wrap"><table className="schedule-table"><thead><tr><th>Operador</th><th>Turno</th><th>Horario</th><th>Días laborables</th><th>Máquina asignada</th><th>Área</th><th>Estado</th><th>Programar</th></tr></thead><tbody>{visibles.map((op) => { const p = porProgramacion[op.id]; const maquina = p?.maquinaId ? porMaquina[p.maquinaId] : null; return <tr key={op.id}><td><div className="schedule-person"><span>{op.nombreCompleto.split(/\s+/).slice(0,2).map((n) => n[0]).join('').toUpperCase()}</span><div><b>{op.nombreCompleto}</b><small>Operario · {op.email}</small></div></div></td><td>{p ? <span className={`schedule-shift schedule-shift--${p.turno.toLowerCase()}`}>{p.turno}</span> : <span className="schedule-unset">Sin programar</span>}</td><td>{p ? <span className="schedule-hours"><Clock3 size={14}/>{p.horaInicio} – {p.horaFin}</span> : '—'}</td><td>{p?.diasSemana || '—'}</td><td><div className="schedule-machine"><Factory size={14}/><span><b>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : p && op.activo ? 'Pendiente de asignación' : 'Sin máquina fija'}</b><small>{p && !op.activo ? 'Horario conservado · sin reserva activa' : maquina?.ubicacion || p?.area || 'Asignación pendiente'}</small></span></div></td><td>{p?.area || '—'}</td><td><span className={`schedule-state ${op.activo ? '' : 'schedule-state--off'}`}><i/>{op.activo ? 'Activo' : 'Inactivo'}</span></td><td><button type="button" className="schedule-edit" disabled={!op.activo} onClick={() => abrirEdicion(op)} aria-label={`${p ? 'Editar' : 'Asignar'} horario de ${op.nombreCompleto}`}><Pencil size={14}/><span>{p ? 'Editar' : 'Asignar'}</span></button></td></tr>; })}</tbody></table></div>}
      <footer className="planner-note">{vista==='horarios' ? `${diasSemana[diaSeleccionado]} · ` : ''}Se muestra la programación guardada, no asistencia ni actividad en tiempo real. Los turnos nocturnos pueden incluir horas del día anterior.</footer>
    </section>
    {editando && <div className="schedule-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget && !guardando)setEditando(null);}}><form className="schedule-modal schedule-modal--planner" role="dialog" aria-modal="true" aria-busy={guardando} aria-labelledby="schedule-editor-title" ref={formularioRef} onSubmit={guardar}>
      <header><span><CalendarDays size={21}/></span><div><h2 id="schedule-editor-title">Configurar horario</h2><small>{editando.nombreCompleto} · Operario</small></div><button type="button" aria-label="Cerrar" onClick={()=>setEditando(null)}><X size={19}/></button></header>
      <fieldset className="planner-form-section"><legend>01 · Turno de trabajo</legend><div className="planner-shift-options">{turnos.map(turno=>{const Icon=iconosTurno[turno];return <label key={turno} className={`shift-color--${turno.toLowerCase()} ${form.turno===turno ? 'is-selected' : ''}`}><input type="radio" name="turno-trabajo" value={turno} checked={form.turno===turno} onChange={()=>cambiarTurno(turno)}/><Icon size={20}/><span>{etiquetasTurno[turno]}</span></label>;})}</div>
        <div className="schedule-form-grid"><label>Hora de inicio<input required type="time" value={form.horaInicio} onChange={event=>setForm({...form,horaInicio:event.target.value})}/></label><label>Hora de finalización<input required type="time" value={form.horaFin} onChange={event=>setForm({...form,horaFin:event.target.value})}/></label></div>
        <ShiftPreview intervals={intervalosVistaPrevia}/>
      </fieldset>
      <fieldset className="planner-form-section schedule-days"><legend>02 · Días laborables</legend><p className="planner-note">{diasSeleccionados.size} días seleccionados · días de inicio del turno</p><div>{diasSemana.map((dia,index)=><label key={dia} className={diasSeleccionados.has(index) ? 'is-selected' : ''}><input type="checkbox" checked={diasSeleccionados.has(index)} onChange={event=>{const seleccionados=obtenerDias(form.diasSemana);if(event.target.checked)seleccionados.add(index);else seleccionados.delete(index);setForm({...form,diasSemana:diasSemana.filter((_,i)=>seleccionados.has(i)).join(', ')});}}/><span>{dia.slice(0,3)}</span><span className="report-sr-only">{dia}</span></label>)}</div></fieldset>
      <fieldset className="planner-form-section"><legend>03 · Asignación de maquinaria</legend><div className="schedule-form-grid"><label className="schedule-form-wide">Máquina asignada<select value={form.maquinaId} onChange={event=>setForm({...form,maquinaId:event.target.value})}><option value="">Sin máquina fija</option>{maquinas.map(machine=><option key={machine.id} value={machine.id} disabled={machine.estadoOperativo!=='OPERATIVA'}>{machine.codigoInterno} · {machine.nombre}{machine.estadoOperativo!=='OPERATIVA' ? ' · Indisponible' : ''}</option>)}</select></label><label className="schedule-form-wide">Área de trabajo<input maxLength="120" value={form.area} onChange={event=>setForm({...form,area:event.target.value})} placeholder="Área o línea de producción"/></label><label className="schedule-form-wide">Indicaciones<textarea rows={3} maxLength="1000" value={form.observaciones} onChange={event=>setForm({...form,observaciones:event.target.value})} placeholder="Instrucciones para el turno"/></label></div></fieldset>
      <div className="planner-save-summary"><b>Resumen de programación</b><p>{etiquetasTurno[form.turno]} · {form.horaInicio || '—'}–{form.horaFin || '—'}{form.horaFin<form.horaInicio ? ' · fin al día siguiente' : ''} · {diasSeleccionados.size} días</p><span>{porMaquina[form.maquinaId] ? `${porMaquina[form.maquinaId].codigoInterno} · ${porMaquina[form.maquinaId].nombre}` : 'Sin máquina fija'}</span></div>
      {(error || conflictoMaquina) && <p className="schedule-conflict" role="alert"><AlertTriangle size={15}/>{error || conflictoMaquina}</p>}
      <footer><button type="button" onClick={()=>setEditando(null)} disabled={guardando}>Cancelar</button><button type="submit" disabled={guardando || Boolean(conflictoMaquina)}><Check size={14}/>{guardando ? 'Guardando…' : 'Guardar horario'}</button></footer>
    </form></div>}
  </section>;
}