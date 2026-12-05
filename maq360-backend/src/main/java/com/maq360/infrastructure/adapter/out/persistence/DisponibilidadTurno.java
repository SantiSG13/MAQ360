package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.exception.ConflictoProgramacionException;
import com.maq360.domain.model.HorarioOperador;
import com.maq360.domain.port.out.ValidarReactivacionOperarioPort;
import org.springframework.stereotype.Component;

import java.time.LocalTime;
import java.util.UUID;

@Component
public class DisponibilidadTurno implements ValidarReactivacionOperarioPort {
    private final SpringDataProgramacionOperadorRepository programaciones;
    private final SpringDataMaquinaRepository maquinas;

    public DisponibilidadTurno(SpringDataProgramacionOperadorRepository programaciones,
                               SpringDataMaquinaRepository maquinas) {
        this.programaciones = programaciones;
        this.maquinas = maquinas;
    }

    @Override
    public void validar(UUID empresaId, UUID operarioId) {
        programaciones.findByEmpresaIdAndOperadorId(empresaId, operarioId)
                .filter(turno -> turno.getMaquinaId() != null)
                .ifPresent(turno -> validarReserva(empresaId, operarioId, turno.getMaquinaId(),
                        turno.getDiasSemana(), LocalTime.parse(turno.getHoraInicio()), LocalTime.parse(turno.getHoraFin()),
                        "No se puede reactivar al operario: su turno anterior coincide con otra reserva activa. Ajusta el turno que ocupa la máquina antes de reactivarlo."));
    }

    public void validarReserva(UUID empresaId, UUID operarioId, UUID maquinaId, String dias,
                               LocalTime inicio, LocalTime fin, String mensajeConflicto) {
        if (maquinaId == null) return;
        if (maquinas.findByIdForUpdate(maquinaId, empresaId).isEmpty()) {
            throw new IllegalArgumentException("La máquina no pertenece a esta empresa o ya no existe.");
        }
        boolean ocupada = programaciones.buscarReservasDeActivos(empresaId, maquinaId).stream()
                .filter(reserva -> !reserva.getOperadorId().equals(operarioId))
                .anyMatch(reserva -> HorarioOperador.seCruzan(dias, inicio, fin,
                        reserva.getDiasSemana(), LocalTime.parse(reserva.getHoraInicio()), LocalTime.parse(reserva.getHoraFin())));
        if (ocupada) throw new ConflictoProgramacionException(mensajeConflicto);
    }
}
