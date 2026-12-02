package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SpringDataEmpresaRepository extends JpaRepository<EmpresaEntity, UUID> {

    boolean existsByNit(String nit);

    Optional<EmpresaEntity> findByNit(String nit);
}
