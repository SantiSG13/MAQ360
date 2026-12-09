import { Pencil } from 'lucide-react';
import { dailyShiftSegments, minuteLabel } from '../utils/shiftPresentation';

export function ShiftPreview({ intervals }) {
  const pieces = [0,1].flatMap(day=>dailyShiftSegments(intervals,day).map(segment=>({...segment,nextDay:day===1})));
  const duration = intervals.reduce((total,[from,to])=>total+to-from,0);
  return <div className="shift-preview"><div className="shift-preview__heading"><span>Distribución del turno</span><b>{duration ? `${Math.floor(duration/60)} h${duration%60 ? ` ${duration%60} min` : ''}` : 'Horario no válido'}</b></div><div className="shift-preview__track" role="img" aria-label={duration ? `${duration} minutos de turno${pieces.some(piece=>piece.nextDay) ? ', finaliza al día siguiente' : ''}` : 'Completa un intervalo válido'}>{pieces.map((piece,index)=><i key={index} className={piece.nextDay ? 'is-next-day' : ''} style={{left:`${piece.start/14.4}%`,width:`${(piece.end-piece.start)/14.4}%`}}/>)}</div><div className="shift-preview__ticks">{[0,360,720,1080,1440].map(value=><span key={value}>{minuteLabel(value)}</span>)}</div>{pieces.some(piece=>piece.nextDay) && <p>La franja de madrugada corresponde al día siguiente.</p>}</div>;
}

export default function ShiftPlanner({ operadores, porProgramacion, porMaquina, day, intervalos, onEdit }) {
  return <div className="shift-planner-scroll" role="region" aria-label="Línea temporal de programación" tabIndex={0}><div className="shift-planner">
    <div className="shift-planner-axis"><span>Operario / máquina</span><div>{[0,240,480,720,960,1200,1440].map(value=><small style={{left:`${value/14.4}%`}} key={value}>{minuteLabel(value)}</small>)}</div></div>
    {operadores.map(operator=>{
      const programacion=porProgramacion[operator.id];
      const machine=porMaquina[programacion?.maquinaId];
      const weekly=programacion && operator.activo ? intervalos(programacion) : [];
      const segments=dailyShiftSegments(weekly,day);
      return <div className={`shift-planner-row ${!operator.activo ? 'is-inactive' : ''}`} key={operator.id}>
        <div className="shift-planner-person"><b>{operator.nombreCompleto}</b><small>{machine ? machine.codigoInterno : programacion?.maquinaId ? 'Detalle del activo no disponible' : 'Sin máquina asignada'}</small><button type="button" disabled={!operator.activo} onClick={()=>onEdit(operator)} aria-label={`${programacion ? 'Editar' : 'Asignar'} horario de ${operator.nombreCompleto}`}><Pencil size={12}/>{programacion ? 'Editar' : 'Asignar'}</button></div>
        <div className="shift-planner-track">{segments.length ? segments.map((segment,index)=>{
          const overnight=programacion.horaFin<programacion.horaInicio;
          // The existing weekly helper splits Sunday at the week boundary.
          const incoming=segment.incoming || overnight && segment.start===0;
          const outgoing=segment.outgoing || overnight && segment.end===1440;
          const assetLabel=machine?.codigoInterno || (programacion.maquinaId ? 'Detalle del activo no disponible' : 'Sin máquina asignada');
          const label=`${programacion.turno} · ${minuteLabel(segment.start)}–${minuteLabel(segment.end)}${incoming ? ' · continuación del día anterior' : ''}${outgoing ? ' · continúa al día siguiente' : ''} · ${assetLabel}`;
          return <div className={'shift-planner-bar shift-color--'+programacion.turno.toLowerCase()} key={index} style={{left:`${segment.start/14.4}%`,width:`${(segment.end-segment.start)/14.4}%`}} role="img" aria-label={label} title={label}><b>{minuteLabel(segment.start)}–{minuteLabel(segment.end)}</b><small>{programacion.turno}{incoming ? ' · del día anterior' : outgoing ? ' · al día siguiente' : ''}</small><small>{assetLabel}</small></div>;
        }) : <span className="shift-planner-unset">{!operator.activo ? 'Operario inactivo · sin reserva activa' : !programacion ? 'Sin programación' : !weekly.length ? 'Horario no representable · consulta la lista' : 'Sin turno en este día'}</span>}</div>
      </div>;
    })}
  </div></div>;
}
