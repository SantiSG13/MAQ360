package com.maq360.infrastructure.security;

import com.maq360.infrastructure.adapter.out.persistence.AuditoriaPlataformaEntity;
import com.maq360.infrastructure.adapter.out.persistence.SpringDataAuditoriaRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public class AuditoriaPlataforma {
    private final SpringDataAuditoriaRepository repository;

    public AuditoriaPlataforma(SpringDataAuditoriaRepository repository) {
        this.repository = repository;
    }

    public void registrar(UUID actorId, String accion, String recurso, UUID recursoId) {
        repository.save(new AuditoriaPlataformaEntity(actorId, accion, recurso, recursoId));
    }

    public List<AuditoriaPlataformaEntity> ultimosRegistros() {
        return repository.findTop200ByOrderByCreatedAtDesc();
    }
}
