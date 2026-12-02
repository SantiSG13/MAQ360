package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record OrdenTrabajoResponse(UUID id, UUID empresaId, UUID maquinaId, UUID asignadoAId, UUID creadoPorId,
                                   TipoOrdenTrabajo tipo, String titulo, String descripcion,
                                   PrioridadOrdenTrabajo prioridad, EstadoOrdenTrabajo estado,
                                   LocalDate fechaLimite, String informe, String comentarioRevision, LocalDateTime createdAt,
                                   LocalDateTime updatedAt, LocalDateTime completedAt) {
    public static OrdenTrabajoResponse fromDomain(OrdenTrabajo o) {
        return new OrdenTrabajoResponse(o.getId(), o.getEmpresaId(), o.getMaquinaId(), o.getAsignadoAId(), o.getCreadoPorId(),
                o.getTipo(), o.getTitulo(), o.getDescripcion(), o.getPrioridad(), o.getEstado(), o.getFechaLimite(),
                o.getInforme(), o.getComentarioRevision(), o.getCreatedAt(), o.getUpdatedAt(), o.getCompletedAt());
    }
}
