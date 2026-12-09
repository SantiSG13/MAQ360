package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record OrdenTrabajoResponse(UUID id, UUID empresaId, UUID maquinaId, UUID asignadoAId, UUID creadoPorId,
                                   TipoOrdenTrabajo tipo, String titulo, String descripcion,
                                   PrioridadOrdenTrabajo prioridad, EstadoOrdenTrabajo estado,
                                   LocalDate fechaInicio, LocalDate fechaLimite, String informe, String comentarioRevision, String materialesUsados, LocalDateTime createdAt,
                                   LocalDateTime updatedAt, LocalDateTime completedAt, SeguimientoMantenimiento seguimiento, UUID mantenimientoAnteriorId) {
    public static OrdenTrabajoResponse fromDomain(OrdenTrabajo o) {
        return new OrdenTrabajoResponse(o.getId(), o.getEmpresaId(), o.getMaquinaId(), o.getAsignadoAId(), o.getCreadoPorId(),
                o.getTipo(), o.getTitulo(), o.getDescripcion(), o.getPrioridad(), o.getEstado(), o.getFechaInicio(), o.getFechaLimite(),
                o.getInforme(), o.getComentarioRevision(), o.getMaterialesUsados(), o.getCreatedAt(), o.getUpdatedAt(), o.getCompletedAt(), o.getSeguimiento(), o.getMantenimientoAnteriorId());
    }
}
