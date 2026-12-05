package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface SpringDataOrdenTrabajoRepository extends JpaRepository<OrdenTrabajoEntity, UUID> {
    List<OrdenTrabajoEntity> findByEmpresaIdOrderByCreatedAtDesc(UUID empresaId);
    List<OrdenTrabajoEntity> findByEmpresaIdAndAsignadoAIdOrderByCreatedAtDesc(UUID empresaId, UUID asignadoAId);
    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
    @Query("select o from OrdenTrabajoEntity o where o.empresaId = :empresaId and (o.asignadoAId = :usuarioId or o.creadoPorId = :usuarioId) order by o.createdAt desc")
    List<OrdenTrabajoEntity> findForUser(@Param("empresaId") UUID empresaId, @Param("usuarioId") UUID usuarioId);
}
