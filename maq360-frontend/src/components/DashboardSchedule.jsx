import { ArrowRight, CalendarClock, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

const hora = (value) => value ? value.slice(0, 5) : 'Sin definir';

export default function DashboardSchedule({ equipo, programaciones, maquinas, loading, error, machineError, onRetry }) {
  // The API exposes recurring programming, not attendance or historical shifts.
  const operadores = equipo.filter((persona) => persona.rol === 'OPERARIO' && persona.activo)
    .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'));
  const turnos = new Map(programaciones.map((turno) => [turno.operadorId, turno]));
  const activos = new Map(maquinas.map((maquina) => [maquina.id, maquina]));
  const visibles = operadores.slice(0, 5);

  return <section className="ops-panel ops-schedule" aria-labelledby="ops-schedule-title">
    <header className="ops-panel__header"><div><span className="ops-panel__eyebrow">PERSONAS Y MAQUINARIA</span><h2 id="ops-schedule-title">Programación de operarios</h2><p>Asignaciones registradas · horas de Bogotá. No indica asistencia en tiempo real.</p></div><Link to="/programacion">Gestionar horarios <ArrowRight size={15} /></Link></header>
    {loading ? <div className="ops-schedule__empty" role="status"><CalendarClock size={20} />Consultando programación…</div>
      : error ? <div className="ops-schedule__empty" role="alert"><span>No se pudo consultar la programación.</span><button type="button" onClick={onRetry}>Reintentar</button></div>
        : !visibles.length ? <div className="ops-schedule__empty"><UsersRound size={22} /><b>No hay operarios activos</b><span>Consulta el equipo y programa sus horarios en el módulo de operadores.</span><Link to="/equipo">Ver equipo <ArrowRight size={14} /></Link></div>
          : <>
            <div className="ops-schedule__scroll" role="region" aria-label="Programación registrada de operarios" tabIndex={0}>
              <table className="ops-schedule__table"><thead><tr><th scope="col">Operario / turno</th><th scope="col">Máquina asignada</th><th scope="col">Inicio</th><th scope="col">Fin</th><th scope="col">Asignación</th></tr></thead>
                <tbody>{visibles.map((operador) => {
                  const turno = turnos.get(operador.id);
                  const maquina = activos.get(turno?.maquinaId);
                  const nocturno = turno?.horaInicio && turno?.horaFin && turno.horaFin < turno.horaInicio;
                  return <tr key={operador.id}>
                    <th scope="row"><span className="ops-schedule__person"><span className="ops-schedule__avatar" aria-hidden="true">{operador.nombreCompleto.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('')}</span><span><b>{operador.nombreCompleto}</b><small>{turno ? `${turno.turno} · ${turno.diasSemana || 'Días sin definir'}` : 'Horario por programar'}</small></span></span></th>
                    <td>{!turno?.maquinaId ? <span className="ops-schedule__unassigned">Sin máquina asignada</span> : <span className="ops-schedule__machine"><b>{maquina ? maquina.nombre : machineError ? 'Detalle no disponible' : 'Máquina asignada'}</b><small>{maquina?.codigoInterno || 'Asignación registrada'}</small></span>}</td>
                    <td className="ops-schedule__time">{hora(turno?.horaInicio)}</td><td className="ops-schedule__time">{hora(turno?.horaFin)}{nocturno && <small>Día siguiente</small>}</td>
                    <td><span className={`ops-schedule__status ${turno?.maquinaId ? '' : 'ops-schedule__status--pending'}`}>{!turno ? 'Sin programación' : turno.maquinaId ? 'Con máquina' : 'Sin máquina'}</span></td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <footer className="ops-schedule__footer"><span>{visibles.length} de {operadores.length} operarios activos</span><Link to="/programacion">Ver programación completa <ArrowRight size={14} /></Link></footer>
          </>}
  </section>;
}
