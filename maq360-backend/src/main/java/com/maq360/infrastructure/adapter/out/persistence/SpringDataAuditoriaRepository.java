package com.maq360.infrastructure.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SpringDataAuditoriaRepository extends JpaRepository<AuditoriaPlataformaEntity, UUID> {
    List<AuditoriaPlataformaEntity> findTop200ByOrderByCreatedAtDesc();
}
