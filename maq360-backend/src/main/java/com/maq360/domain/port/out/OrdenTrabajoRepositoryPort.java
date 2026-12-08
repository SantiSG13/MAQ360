package com.maq360.domain.port.out;

import com.maq360.domain.model.OrdenTrabajo;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrdenTrabajoRepositoryPort {
    OrdenTrabajo guardar(OrdenTrabajo orden);
    boolean tieneIntervencionActiva(UUID empresaId, UUID maquinaId);
    Optional<OrdenTrabajo> buscarPorId(UUID id);
    Optional<OrdenTrabajo> buscarParaActualizar(UUID id, UUID empresaId);
    List<OrdenTrabajo> listarPorEmpresa(UUID empresaId);
    List<OrdenTrabajo> listarPorAsignado(UUID empresaId, UUID usuarioId);
    List<OrdenTrabajo> listarParaUsuario(UUID empresaId, UUID usuarioId);
}
