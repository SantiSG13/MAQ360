import {useState} from 'react';
import {ordenTrabajoService} from '../services/ordenTrabajoService';
export default function ContinuacionMantenimiento({orden,esJefe,equipo,ordenes,maquina,onUpdated,compacta=false}){
 const [abierto,setAbierto]=useState(false),[ocupado,setOcupado]=useState(false),[error,setError]=useState(''),[exito,setExito]=useState('');
 const [datos,setDatos]=useState({tecnicoId:orden.asignadoAId||'',fechaInicio:'',titulo:('Continuación · '+orden.titulo).slice(0,150),instrucciones:orden.seguimiento?.pendientes||''});
 const hijas=ordenes.filter(o=>o.mantenimientoAnteriorId===orden.id);
 const vigente=hijas.find(o=>o.estado!=='CANCELADA');
 const anterior=ordenes.find(o=>o.id===orden.mantenimientoAnteriorId);
 const elegible=esJefe && orden.estado==='COMPLETADA' && orden.seguimiento?.resultado==='INCOMPLETO' && !vigente;
 async function guardar(e){e.preventDefault();if(ocupado)return;setOcupado(true);setError('');try{await ordenTrabajoService.continuar(orden.id,datos);setExito('Continuación programada. La máquina permanece indisponible.');setAbierto(false);await onUpdated();}catch(err){setError(err.message);}finally{setOcupado(false);}}
 return <div className="maintenance-editor maintenance-continuation">
 {!compacta && orden.mantenimientoAnteriorId && <p className="work-hint"><b>Continuación</b> · {anterior ? anterior.titulo : 'Intervención anterior vinculada. Consulta el contexto en las instrucciones.'}</p>}
 {!compacta && orden.seguimiento?.resultado==='INCOMPLETO' && <p className="work-hint">Disponibilidad: {maquina?.estadoOperativo?.replaceAll('_',' ')||'Consulta la ficha de máquina'}. Los trabajos pendientes requieren una continuación aprobada completa.</p>}
 {!compacta && hijas.length>0 && <ul>{hijas.map(o=><li key={o.id}>Continuación: {o.titulo} · {o.estado.replaceAll('_',' ')} · {o.fechaInicio}</li>)}</ul>}
 {error && <p role="alert" className="work-message work-message--error">{error}</p>}{exito && <p role="status">{exito}</p>}
 {elegible && Object.hasOwn(orden,'mantenimientoAnteriorId') && <button type="button" className="work-action" aria-expanded={abierto} onClick={()=>setAbierto(!abierto)}>Programar continuación</button>}
 {elegible && !Object.hasOwn(orden,'mantenimientoAnteriorId') && <p role="status">La programación de continuaciones requiere integrar MAQ-008.4C.</p>}
 {abierto && <form onSubmit={guardar} className="maintenance-editor"><p>Máquina original conservada. Nuevo plazo: cinco días de lunes a viernes desde el día siguiente al inicio.</p><label>Técnico responsable<select required value={datos.tecnicoId} onChange={e=>setDatos({...datos,tecnicoId:e.target.value})} disabled={ocupado}><option value="">Selecciona un técnico</option>{equipo.filter(p=>p.activo&&p.rol==='TECNICO').map(p=><option key={p.id} value={p.id}>{p.nombreCompleto}</option>)}</select></label><label>Fecha de inicio<input type="date" required value={datos.fechaInicio} onChange={e=>setDatos({...datos,fechaInicio:e.target.value})} disabled={ocupado}/></label><label>Asunto<input required maxLength={150} value={datos.titulo} onChange={e=>setDatos({...datos,titulo:e.target.value})} disabled={ocupado}/></label><label>Instrucciones y trabajos pendientes<textarea required maxLength={4000} rows={4} value={datos.instrucciones} onChange={e=>setDatos({...datos,instrucciones:e.target.value})} disabled={ocupado}/></label><button className="work-action" disabled={ocupado}>{ocupado?'Programando…':'Guardar continuación'}</button></form>}
 </div>;
}
