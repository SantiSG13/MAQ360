package com.maq360.infrastructure.adapter.out.persistence;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface SpringDataReporteOperarioRepository extends JpaRepository<ReporteOperarioEntity, UUID> {
    List<ReporteOperarioEntity> findByEmpresaIdOrderByCreadoAtDesc(UUID empresaId);
    List<ReporteOperarioEntity> findByEmpresaIdAndAutorIdOrderByCreadoAtDesc(UUID empresaId, UUID autorId);

    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
    boolean existsByEmpresaIdAndAutorIdAndMaquinaId(UUID empresaId, UUID autorId, UUID maquinaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ReporteOperarioEntity r where r.id = :id and r.empresaId = :empresa")
    Optional<ReporteOperarioEntity> buscarParaActualizar(@Param("id") UUID id, @Param("empresa") UUID empresa);
}
