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
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ProgramacionOperadorEntity p where p.empresaId = :empresa and p.maquinaId = :maquina order by p.id")
    List<ProgramacionOperadorEntity> bloquearAsignaciones(@Param("empresa") UUID empresa, @Param("maquina") UUID maquina);

    @org.springframework.data.jpa.repository.Modifying
    @Query(value = """
            insert into reporte_liberaciones
              (reporte_id, programacion_id, empresa_id, operador_id, maquina_id, turno, hora_inicio, hora_fin, dias_semana, liberado_at)
            select :reporte, id, empresa_id, operador_id, maquina_id, turno, hora_inicio, hora_fin, dias_semana, :ahora
            from programacion_operadores
            where empresa_id = :empresa and maquina_id = :maquina
            """, nativeQuery = true)
    void registrarLiberaciones(@Param("reporte") UUID reporte, @Param("empresa") UUID empresa,
                              @Param("maquina") UUID maquina, @Param("ahora") java.time.LocalDateTime ahora);

    boolean existsByEmpresaIdAndMaquinaId(UUID empresaId, UUID maquinaId);
}
