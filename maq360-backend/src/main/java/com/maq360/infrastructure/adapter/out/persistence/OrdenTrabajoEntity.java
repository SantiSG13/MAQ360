package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.EstadoOrdenTrabajo;
import com.maq360.domain.model.PrioridadOrdenTrabajo;
import com.maq360.domain.model.TipoOrdenTrabajo;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ordenes_trabajo", indexes = {
        @Index(name = "idx_ordenes_empresa_creacion", columnList = "empresa_id,created_at"),
        @Index(name = "idx_ordenes_asignado_estado", columnList = "asignado_a_id,estado")
})
public class OrdenTrabajoEntity {
    @Embedded private SeguimientoMantenimientoEmbebido seguimiento = new SeguimientoMantenimientoEmbebido(com.maq360.domain.model.SeguimientoMantenimiento.vacio());
    @Id @Column(nullable = false, updatable = false) private UUID id;
    @Column(name = "empresa_id", nullable = false, updatable = false) private UUID empresaId;
    @Column(name = "maquina_id") private UUID maquinaId;
    @Column(name = "asignado_a_id") private UUID asignadoAId;
    @Column(name = "creado_por_id", nullable = false, updatable = false) private UUID creadoPorId;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private TipoOrdenTrabajo tipo;
    @Column(nullable = false, length = 150) private String titulo;
    @Column(nullable = false, length = 4000) private String descripcion;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private PrioridadOrdenTrabajo prioridad;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private EstadoOrdenTrabajo estado;
    @Column(name = "fecha_inicio") private LocalDate fechaInicio;
    @Column(name = "fecha_limite") private LocalDate fechaLimite;
    @Column(length = 4000) private String informe;
    @Column(name = "comentario_revision", length = 4000) private String comentarioRevision;
    @Column(name = "materiales_usados", length = 4000) private String materialesUsados;
    @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;
    @Column(name = "completed_at") private LocalDateTime completedAt;

    @Column(name="mantenimiento_anterior_id") private UUID mantenimientoAnteriorId;
    public UUID getMantenimientoAnteriorId(){return mantenimientoAnteriorId;}
    public void setMantenimientoAnteriorId(UUID id){mantenimientoAnteriorId=id;}
    protected OrdenTrabajoEntity() {}
    public OrdenTrabajoEntity(UUID id, UUID empresaId, UUID maquinaId, UUID asignadoAId, UUID creadoPorId,
                              TipoOrdenTrabajo tipo, String titulo, String descripcion, PrioridadOrdenTrabajo prioridad,
                              EstadoOrdenTrabajo estado, LocalDate fechaInicio, LocalDate fechaLimite, String informe, String comentarioRevision,
                              LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime completedAt, String materialesUsados) {
        this.id=id; this.empresaId=empresaId; this.maquinaId=maquinaId; this.asignadoAId=asignadoAId;
        this.creadoPorId=creadoPorId; this.tipo=tipo; this.titulo=titulo; this.descripcion=descripcion;
        this.prioridad=prioridad; this.estado=estado; this.fechaInicio=fechaInicio; this.fechaLimite=fechaLimite; this.informe=informe; this.comentarioRevision=comentarioRevision;
        this.createdAt=createdAt; this.updatedAt=updatedAt; this.completedAt=completedAt;
        this.materialesUsados=materialesUsados;
    }
    public com.maq360.domain.model.SeguimientoMantenimiento getSeguimiento() {
        return seguimiento == null ? com.maq360.domain.model.SeguimientoMantenimiento.vacio() : seguimiento.dominio();
    }
    public void setSeguimiento(com.maq360.domain.model.SeguimientoMantenimiento s) { seguimiento = new SeguimientoMantenimientoEmbebido(s); }
    public UUID getId(){return id;} public UUID getEmpresaId(){return empresaId;} public UUID getMaquinaId(){return maquinaId;}
    public UUID getAsignadoAId(){return asignadoAId;} public UUID getCreadoPorId(){return creadoPorId;}
    public TipoOrdenTrabajo getTipo(){return tipo;} public String getTitulo(){return titulo;} public String getDescripcion(){return descripcion;}
    public PrioridadOrdenTrabajo getPrioridad(){return prioridad;} public EstadoOrdenTrabajo getEstado(){return estado;}
    public LocalDate getFechaInicio(){return fechaInicio;}
    public LocalDate getFechaLimite(){return fechaLimite;} public String getInforme(){return informe;}
    public String getComentarioRevision(){return comentarioRevision;}
    public String getMaterialesUsados(){return materialesUsados;}
    public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;}
    public LocalDateTime getCompletedAt(){return completedAt;}
}
