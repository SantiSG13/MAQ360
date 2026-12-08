package com.maq360.infrastructure.adapter.out.persistence;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataOrdenTrabajoRepository extends JpaRepository<OrdenTrabajoEntity, UUID> {
    @Query("""
            select count(o) > 0 from OrdenTrabajoEntity o
            where o.empresaId = :empresa and o.maquinaId = :maquina
              and o.estado not in :cerrados
              and (o.tipo = :mantenimiento or (o.tipo = :falla and o.asignadoAId is not null))
            """)
    boolean tieneIntervencionActiva(@Param("empresa") UUID empresa, @Param("maquina") UUID maquina,
            @Param("cerrados") java.util.Collection<com.maq360.domain.model.EstadoOrdenTrabajo> cerrados,
            @Param("mantenimiento") com.maq360.domain.model.TipoOrdenTrabajo mantenimiento,
            @Param("falla") com.maq360.domain.model.TipoOrdenTrabajo falla);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrdenTrabajoEntity o where o.id = :id and o.empresaId = :empresaId")
    Optional<OrdenTrabajoEntity> buscarParaActualizar(@Param("id") UUID id, @Param("empresaId") UUID empresaId);

    List<OrdenTrabajoEntity> findByEmpresaIdOrderByCreatedAtDesc(UUID empresaId);
    List<OrdenTrabajoEntity> findByEmpresaIdAndAsignadoAIdOrderByCreatedAtDesc(UUID empresaId, UUID asignadoAId);
    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
    boolean existsByEmpresaIdAndMaquinaIdAndAsignadoAId(UUID empresaId, UUID maquinaId, UUID usuarioId);
    boolean existsByEmpresaIdAndMaquinaIdAndCreadoPorId(UUID empresaId, UUID maquinaId, UUID usuarioId);

    @Query("select o from OrdenTrabajoEntity o where o.empresaId = :empresaId and (o.asignadoAId = :usuarioId or o.creadoPorId = :usuarioId) order by o.createdAt desc")
    List<OrdenTrabajoEntity> findForUser(@Param("empresaId") UUID empresaId, @Param("usuarioId") UUID usuarioId);
}
