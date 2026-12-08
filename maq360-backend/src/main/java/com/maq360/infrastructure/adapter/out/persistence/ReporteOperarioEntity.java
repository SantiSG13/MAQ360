package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.PrioridadOrdenTrabajo;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "reportes_operarios")
public class ReporteOperarioEntity {
    public enum Tipo { MAQUINARIA, INFORMATIVO }
    public enum Estado { PENDIENTE, INFORMATIVO, CONVERTIDO }

    @Id public UUID id;
    @Column(nullable = false) public UUID empresaId;
    @Column(nullable = false) public UUID autorId;
    public UUID maquinaId;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) public Tipo tipo;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) public Estado estado;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) public PrioridadOrdenTrabajo urgencia;
    @Column(nullable = false, length = 150) public String asunto;
    @Column(nullable = false, length = 4000) public String descripcion;
    @Column(nullable = false) public LocalDateTime creadoAt;
    public UUID revisorId;
    public LocalDateTime revisadoAt;
    @Column(length = 4000) public String observacion;
    @Column(unique = true) public UUID mantenimientoId;

    protected ReporteOperarioEntity() {}

    public ReporteOperarioEntity(UUID empresaId, UUID autorId, UUID maquinaId, Tipo tipo,
                                 PrioridadOrdenTrabajo urgencia, String asunto, String descripcion, LocalDateTime ahora) {
        this.id = UUID.randomUUID();
        this.empresaId = empresaId;
        this.autorId = autorId;
        this.maquinaId = maquinaId;
        this.tipo = tipo;
        this.urgencia = urgencia;
        this.asunto = asunto.strip();
        this.descripcion = descripcion.strip();
        this.creadoAt = ahora;
        this.estado = Estado.PENDIENTE;
    }

    public void resolver(Estado resultado, UUID revisorId, LocalDateTime ahora, String observacion, UUID mantenimientoId) {
        this.estado = resultado;
        this.revisorId = revisorId;
        this.revisadoAt = ahora;
        this.observacion = observacion;
        this.mantenimientoId = mantenimientoId;
    }
}
