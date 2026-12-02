import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Clock3, Factory, RefreshCw, Search, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { mantenimientoPreventivoService } from '../services/mantenimientoPreventivoService';
import { maquinaService } from '../services/maquinaService';
import { usuarioService } from '../services/usuarioService';
import './MantenimientosTecnicoPage.css';

const fechaHoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const diferenciaDias = (fecha) => Math.ceil((new Date(`${fecha}T12:00:00`) - new Date(`${fechaHoy()}T12:00:00`)) / 86400000);

function estado(plan) {
  if (!plan.activo) return { key: 'PAUSADO', label: 'Plan pausado', description: 'Consulta con tu jefe para reactivar este plan.' };
  if (plan.ordenActivaId) return { key: 'EN_CURSO', label: 'Trabajo en curso', description: 'Ya existe una orden activa asociada a este mantenimiento.' };
  const dias = diferenciaDias(plan.proximaFecha);
  if (dias < 0) return { key: 'PENDIENTE', label: 'Pendiente · vencido', description: `Venció hace ${Math.abs(dias)} día${Math.abs(dias) === 1 ? '' : 's'}.` };
  if (dias === 0) return { key: 'HOY', label: 'Programado para hoy', description: 'Este mantenimiento está previsto para hoy.' };
  return { key: 'PROGRAMADO', label: 'Programado', description: `Próximo mantenimiento en ${dias} día${dias === 1 ? '' : 's'}.` };
}

export default function MantenimientosTecnicoPage({ empresa = false }) {
  const [planes, setPlanes] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [filtro, setFiltro] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const solicitudes = [empresa ? mantenimientoPreventivoService.listar() : mantenimientoPreventivoService.listarMios(), maquinaService.listar()];
      if (empresa) solicitudes.push(usuarioService.listarEquipo());
      const [mantenimientos, activos, personas = []] = await Promise.all(solicitudes);
      setPlanes(mantenimientos.filter((plan) => plan.activo)); setMaquinas(activos); setEquipo(personas);
    } catch (e) { setError(e.message || 'No se pudieron consultar tus mantenimientos.'); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const porMaquina = useMemo(() => Object.fromEntries(maquinas.map((m) => [m.id, m])), [maquinas]);
  const porTecnico = useMemo(() => Object.fromEntries(equipo.map((p) => [p.id, p])), [equipo]);
  const resumen = useMemo(() => ({ pendientes: planes.filter((p) => p.activo && !p.ordenActivaId && diferenciaDias(p.proximaFecha) <= 0).length,
    programados: planes.filter((p) => p.activo && !p.ordenActivaId && diferenciaDias(p.proximaFecha) > 0).length,
    enCurso: planes.filter((p) => Boolean(p.ordenActivaId)).length }), [planes]);
  const visibles = useMemo(() => planes.filter((plan) => {
    const status = estado(plan); const maquina = porMaquina[plan.maquinaId];
    const coincideFiltro = filtro === 'TODOS' || (filtro === 'PENDIENTES' && ['PENDIENTE', 'HOY'].includes(status.key)) || (filtro === 'PROGRAMADOS' && status.key === 'PROGRAMADO') || (filtro === 'EN_CURSO' && status.key === 'EN_CURSO');
    const texto = `${plan.nombre} ${maquina?.nombre || ''} ${maquina?.codigoInterno || ''} ${plan.instrucciones}`.toLocaleLowerCase();
    return coincideFiltro && (!busqueda.trim() || texto.includes(busqueda.trim().toLocaleLowerCase()));
  }).sort((a, b) => a.proximaFecha.localeCompare(b.proximaFecha)), [planes, filtro, busqueda, porMaquina]);

  return <section className="tech-maintenance-page">
    <header className="tech-maintenance-header"><div><span className="tech-maintenance-eyebrow"><Wrench size={14}/> {empresa ? 'SEGUIMIENTO TÉCNICO DE PLANTA' : 'PLAN DE MANTENIMIENTO TÉCNICO'}</span><h1>{empresa ? 'Mantenimientos' : 'Mis mantenimientos'}</h1><p>{empresa ? 'Planes preventivos activos, pendientes y programados para los técnicos de tu empresa.' : 'Revisa tus servicios preventivos pendientes, programados y en curso.'}</p></div><button type="button" onClick={cargar}><RefreshCw size={15}/> Actualizar</button></header>
    {error && <p className="tech-maintenance-alert"><AlertTriangle size={16}/>{error}</p>}
    <div className="tech-maintenance-stats"><article className="is-pending"><span>PENDIENTES</span><b>{cargando ? '—' : resumen.pendientes}</b><small>Vencidos o para hoy</small></article><article><span>PROGRAMADOS</span><b>{cargando ? '—' : resumen.programados}</b><small>Próximas fechas</small></article><article className="is-active"><span>EN CURSO</span><b>{cargando ? '—' : resumen.enCurso}</b><small>Con orden activa</small></article></div>
    <div className="tech-maintenance-toolbar"><div className="tech-maintenance-search"><Search size={15}/><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por plan o máquina"/></div><select aria-label="Filtrar mantenimientos" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="TODOS">Todos</option><option value="PENDIENTES">Pendientes</option><option value="PROGRAMADOS">Programados</option><option value="EN_CURSO">En curso</option></select></div>
    {cargando ? <div className="tech-maintenance-empty">Cargando mantenimientos…</div> : !visibles.length ? <div className="tech-maintenance-empty"><CalendarClock size={25}/><b>{planes.length ? 'No hay coincidencias' : empresa ? 'Sin mantenimientos activos' : 'No tienes mantenimientos asignados'}</b><span>{planes.length ? 'Cambia el filtro o la búsqueda para consultar otros planes.' : empresa ? 'Los preventivos asignados a técnicos aparecerán aquí.' : 'Cuando el jefe te asigne un plan preventivo, aparecerá aquí con su máquina y fecha.'}</span></div> : <div className="tech-maintenance-list">{visibles.map((plan) => {
      const maquina = porMaquina[plan.maquinaId]; const status = estado(plan); const tecnico = porTecnico[plan.tecnicoId];
      return <article key={plan.id} className={`tech-maintenance-card tech-maintenance-card--${status.key.toLowerCase()}`}><div className="tech-maintenance-card__top"><span className={`tech-maintenance-status tech-maintenance-status--${status.key.toLowerCase()}`}>{status.key === 'EN_CURSO' ? <Wrench size={13}/> : status.key === 'PENDIENTE' ? <AlertTriangle size={13}/> : status.key === 'PAUSADO' ? <Clock3 size={13}/> : <CalendarClock size={13}/>} {status.label}</span><span className="tech-maintenance-interval">Cada {plan.intervaloDias} días</span></div><h2>{plan.nombre}</h2><div className="tech-maintenance-machine"><Factory size={15}/><span><b>{maquina ? `${maquina.codigoInterno} · ${maquina.nombre}` : 'Máquina no disponible'}</b><small>{maquina?.ubicacion || ''}</small></span></div>{empresa && <p className="tech-maintenance-assignee">Técnico responsable: <b>{tecnico?.nombreCompleto || 'No disponible'}</b></p>}<p className="tech-maintenance-instructions">{plan.instrucciones}</p><div className="tech-maintenance-card__meta"><span><small>FECHA PROGRAMADA</small><b><CalendarClock size={13}/>{plan.proximaFecha}</b></span><span><small>ÚLTIMO SERVICIO</small><b>{plan.ultimoMantenimientoAt ? new Date(plan.ultimoMantenimientoAt).toLocaleDateString('es-CO') : 'Sin registro'}</b></span><span><small>SEGUIMIENTO</small><b>{status.description}</b></span></div>{plan.ordenActivaId && !empresa && <Link className="tech-maintenance-action" to="/tareas">Abrir orden de trabajo <ArrowRight size={14}/></Link>}{plan.ordenActivaId && empresa && <span className="tech-maintenance-note"><Wrench size={14}/>Orden de trabajo asignada al técnico responsable.</span>}{plan.activo && !plan.ordenActivaId && <span className="tech-maintenance-note"><CheckCircle2 size={14}/>Plan activo. La orden de ejecución será habilitada por el jefe.</span>}</article>;
    })}</div>}
  </section>;
}
