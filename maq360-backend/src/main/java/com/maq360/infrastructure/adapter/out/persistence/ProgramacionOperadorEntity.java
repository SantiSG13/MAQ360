package com.maq360.infrastructure.adapter.out.persistence;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "programacion_operadores", uniqueConstraints = @UniqueConstraint(
        name = "uk_programacion_operador", columnNames = "operador_id"))
public class ProgramacionOperadorEntity {
    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;
    @Column(name = "empresa_id", nullable = false)
    private UUID empresaId;
    @Column(name = "operador_id", nullable = false)
    private UUID operadorId;
    @Column(name = "maquina_id")
    private UUID maquinaId;
    @Column(nullable = false, length = 30)
    private String turno;
    @Column(name = "hora_inicio", nullable = false, length = 5)
    private String horaInicio;
    @Column(name = "hora_fin", nullable = false, length = 5)
    private String horaFin;
    @Column(name = "dias_semana", nullable = false, length = 100)
    private String diasSemana;
    @Column(length = 120)
    private String area;
    @Column(length = 1000)
    private String observaciones;
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected ProgramacionOperadorEntity() {}

    public ProgramacionOperadorEntity(UUID id, UUID empresaId, UUID operadorId, UUID maquinaId,
            String turno, String horaInicio, String horaFin, String diasSemana, String area,
            String observaciones, LocalDateTime updatedAt) {
        this.id = id; this.empresaId = empresaId; this.operadorId = operadorId;
        this.maquinaId = maquinaId; this.turno = turno; this.horaInicio = horaInicio;
        this.horaFin = horaFin; this.diasSemana = diasSemana; this.area = area;
        this.observaciones = observaciones; this.updatedAt = updatedAt;
    }
    public UUID getId() { return id; }
    public UUID getEmpresaId() { return empresaId; }
    public UUID getOperadorId() { return operadorId; }
    public void liberarMaquina() { this.maquinaId = null; }
    public UUID getMaquinaId() { return maquinaId; }
    public String getTurno() { return turno; }
    public String getHoraInicio() { return horaInicio; }
    public String getHoraFin() { return horaFin; }
    public String getDiasSemana() { return diasSemana; }
    public String getArea() { return area; }
    public String getObservaciones() { return observaciones; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
