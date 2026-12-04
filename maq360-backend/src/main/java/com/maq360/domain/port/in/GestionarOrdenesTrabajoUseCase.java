package com.maq360.domain.port.in;

import com.maq360.domain.model.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface GestionarOrdenesTrabajoUseCase {
    List<OrdenTrabajo> listar(UUID empresaId, UUID usuarioId, RolUsuario rol);
    OrdenTrabajo crear(CrearOrdenCommand command);
    OrdenTrabajo reportarFalla(ReportarFallaCommand command);
    OrdenTrabajo asignar(UUID empresaId, UUID ordenId, UUID empleadoId);
    OrdenTrabajo cambiarEstado(UUID empresaId, UUID ordenId, UUID actorId, EstadoOrdenTrabajo estado, String informe, String materialesUsados);
    OrdenTrabajo cancelar(UUID empresaId, UUID ordenId);
    OrdenTrabajo resolverRevision(UUID empresaId, UUID ordenId, boolean aprobado, String comentario);

    record CrearOrdenCommand(UUID empresaId, UUID creadorId, UUID maquinaId, UUID empleadoId,
                             TipoOrdenTrabajo tipo, String titulo, String descripcion,
                             PrioridadOrdenTrabajo prioridad, LocalDate fechaInicio, LocalDate fechaLimite) {}
    record ReportarFallaCommand(UUID empresaId, UUID creadorId, UUID maquinaId,
                                String titulo, String descripcion, PrioridadOrdenTrabajo prioridad) {}
}
