package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataProgramacionOperadorRepository extends JpaRepository<ProgramacionOperadorEntity, UUID> {
    List<ProgramacionOperadorEntity> findByEmpresaId(UUID empresaId);
    Optional<ProgramacionOperadorEntity> findByEmpresaIdAndOperadorId(UUID empresaId, UUID operadorId);
    @Query("""
            select p from ProgramacionOperadorEntity p
            where p.empresaId = :empresaId and p.maquinaId = :maquinaId
              and exists (select u.id from UsuarioEntity u
                          where u.id = p.operadorId and u.empresaId = p.empresaId and u.activo = true)
            """)
    List<ProgramacionOperadorEntity> buscarReservasDeActivos(
            @Param("empresaId") UUID empresaId, @Param("maquinaId") UUID maquinaId);
    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
}
