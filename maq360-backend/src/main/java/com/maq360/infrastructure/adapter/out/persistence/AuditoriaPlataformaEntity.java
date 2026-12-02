package com.maq360.infrastructure.adapter.out.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "auditoria_plataforma")
public class AuditoriaPlataformaEntity {
    @Id
    private UUID id;
    @Column(name = "actor_id", nullable = false)
    private UUID actorId;
    @Column(nullable = false, length = 80)
    private String accion;
    @Column(nullable = false, length = 80)
    private String recurso;
    @Column(name = "recurso_id")
    private UUID recursoId;
    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected AuditoriaPlataformaEntity() { }

    public AuditoriaPlataformaEntity(UUID actorId, String accion, String recurso, UUID recursoId) {
        this.id = UUID.randomUUID();
        this.actorId = actorId;
        this.accion = accion;
        this.recurso = recurso;
        this.recursoId = recursoId;
        this.createdAt = LocalDateTime.now();
    }

    public UUID getId() { return id; }
    public UUID getActorId() { return actorId; }
    public String getAccion() { return accion; }
    public String getRecurso() { return recurso; }
    public UUID getRecursoId() { return recursoId; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
