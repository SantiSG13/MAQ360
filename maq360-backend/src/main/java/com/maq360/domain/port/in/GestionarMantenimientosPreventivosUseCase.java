package com.maq360.domain.port.in;

import com.maq360.domain.model.MantenimientoPreventivo;
import com.maq360.domain.model.OrdenTrabajo;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface GestionarMantenimientosPreventivosUseCase {
    List<MantenimientoPreventivo> listar(UUID empresaId);
    MantenimientoPreventivo crear(PlanCommand command);
    MantenimientoPreventivo actualizar(UUID empresaId, UUID planId, PlanCommand command);
    MantenimientoPreventivo cambiarActivo(UUID empresaId, UUID planId, boolean activo);
    void eliminar(UUID empresaId, UUID planId);
    OrdenTrabajo generarOrden(UUID empresaId, UUID planId, UUID creadorId);

    record PlanCommand(UUID empresaId, UUID creadorId, UUID maquinaId, UUID tecnicoId, String nombre,
                       String instrucciones, int intervaloDias, LocalDate proximaFecha) {}
}
