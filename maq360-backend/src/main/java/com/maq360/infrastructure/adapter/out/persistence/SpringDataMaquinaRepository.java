package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import jakarta.persistence.LockModeType;

/**
 * Repositorio Spring Data JPA para la entidad MaquinaEntity.
 * 
 * Spring genera automáticamente las implementaciones SQL
 * en tiempo de ejecución según las firmas de los métodos.
 */
@Repository
public interface SpringDataMaquinaRepository extends JpaRepository<MaquinaEntity, UUID> {

    /**
     * Busca por el identificador público QR (para el pasaporte digital).
     */
    Optional<MaquinaEntity> findByIdentificadorPublicoQR(UUID identificadorPublicoQR);

    /**
     * Lista todas las máquinas pertenecientes a una empresa.
     */
    List<MaquinaEntity> findByEmpresaId(UUID empresaId);

    /**
     * Comprueba si ya existe una máquina con el código interno en la empresa dada.
     */
    boolean existsByEmpresaIdAndCodigoInterno(UUID empresaId, String codigoInterno);

    /**
     * Comprueba si ya existe una máquina con el número de serie en la empresa dada.
     */
    boolean existsByEmpresaIdAndNumeroSerie(UUID empresaId, String numeroSerie);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from MaquinaEntity m where m.id = :id and m.empresaId = :empresaId")
    Optional<MaquinaEntity> findByIdForUpdate(@Param("id") UUID id, @Param("empresaId") UUID empresaId);
}
