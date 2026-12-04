package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataProgramacionOperadorRepository extends JpaRepository<ProgramacionOperadorEntity, UUID> {
    List<ProgramacionOperadorEntity> findByEmpresaId(UUID empresaId);
    Optional<ProgramacionOperadorEntity> findByEmpresaIdAndOperadorId(UUID empresaId, UUID operadorId);
    List<ProgramacionOperadorEntity> findByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
}
