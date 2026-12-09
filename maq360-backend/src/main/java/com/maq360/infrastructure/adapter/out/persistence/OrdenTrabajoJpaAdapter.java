package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.OrdenTrabajo;
import com.maq360.domain.port.out.OrdenTrabajoRepositoryPort;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class OrdenTrabajoJpaAdapter implements OrdenTrabajoRepositoryPort {
    private final SpringDataOrdenTrabajoRepository repository;
    public OrdenTrabajoJpaAdapter(SpringDataOrdenTrabajoRepository repository) { this.repository = repository; }
    @Override public boolean tieneIntervencionActiva(UUID empresaId, UUID maquinaId) {
        return repository.tieneIntervencionActiva(empresaId, maquinaId,
                java.util.Set.of(com.maq360.domain.model.EstadoOrdenTrabajo.COMPLETADA, com.maq360.domain.model.EstadoOrdenTrabajo.CANCELADA),
                com.maq360.domain.model.TipoOrdenTrabajo.MANTENIMIENTO, com.maq360.domain.model.TipoOrdenTrabajo.REPORTE_FALLA);
    }

    @Override public OrdenTrabajo guardar(OrdenTrabajo orden) { return toDomain(repository.save(toEntity(orden))); }
    @Override public Optional<OrdenTrabajo> buscarPorId(UUID id) { return repository.findById(id).map(this::toDomain); }
    @Override public Optional<OrdenTrabajo> buscarParaActualizar(UUID id, UUID empresaId) {
        return repository.buscarParaActualizar(id, empresaId).map(this::toDomain);
    }
    @Override public List<OrdenTrabajo> listarPorEmpresa(UUID empresaId) {
        return repository.findByEmpresaIdOrderByCreatedAtDesc(empresaId).stream().map(this::toDomain).toList();
    }
    @Override public List<OrdenTrabajo> listarPorAsignado(UUID empresaId, UUID usuarioId) {
        return repository.findByEmpresaIdAndAsignadoAIdOrderByCreatedAtDesc(empresaId, usuarioId).stream().map(this::toDomain).toList();
    }
    @Override public List<OrdenTrabajo> listarParaUsuario(UUID empresaId, UUID usuarioId) {
        return repository.findForUser(empresaId, usuarioId).stream().map(this::toDomain).toList();
    }
    private OrdenTrabajoEntity toEntity(OrdenTrabajo o) {
        var entity = new OrdenTrabajoEntity(o.getId(), o.getEmpresaId(), o.getMaquinaId(), o.getAsignadoAId(), o.getCreadoPorId(),
                o.getTipo(), o.getTitulo(), o.getDescripcion(), o.getPrioridad(), o.getEstado(), o.getFechaInicio(), o.getFechaLimite(),
                o.getInforme(), o.getComentarioRevision(), o.getCreatedAt(), o.getUpdatedAt(), o.getCompletedAt(), o.getMaterialesUsados());
        entity.setSeguimiento(o.getSeguimiento());
        entity.setMantenimientoAnteriorId(o.getMantenimientoAnteriorId());
        return entity;
    }
    private OrdenTrabajo toDomain(OrdenTrabajoEntity e) {
        var orden = OrdenTrabajo.reconstituir(e.getId(), e.getEmpresaId(), e.getMaquinaId(), e.getAsignadoAId(), e.getCreadoPorId(),
                e.getTipo(), e.getTitulo(), e.getDescripcion(), e.getPrioridad(), e.getEstado(), e.getFechaInicio(), e.getFechaLimite(),
                e.getInforme(), e.getComentarioRevision(), e.getCreatedAt(), e.getUpdatedAt(), e.getCompletedAt(), e.getMaterialesUsados());
        orden.restaurarSeguimiento(e.getSeguimiento());
        orden.restaurarMantenimientoAnterior(e.getMantenimientoAnteriorId());
        return orden;
    }
}
