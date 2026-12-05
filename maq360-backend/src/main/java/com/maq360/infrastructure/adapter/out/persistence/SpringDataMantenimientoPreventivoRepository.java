package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataMantenimientoPreventivoRepository extends JpaRepository<MantenimientoPreventivoEntity,UUID> {
    List<MantenimientoPreventivoEntity> findByEmpresaIdOrderByProximaFechaAsc(UUID empresaId);
    Optional<MantenimientoPreventivoEntity> findByOrdenActivaId(UUID ordenActivaId);
    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
}
