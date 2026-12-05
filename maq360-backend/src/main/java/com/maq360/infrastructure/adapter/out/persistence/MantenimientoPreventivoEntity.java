package com.maq360.infrastructure.adapter.out.persistence;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name="mantenimientos_preventivos", uniqueConstraints={@UniqueConstraint(name="uk_preventivos_orden_activa",columnNames="orden_activa_id")}, indexes={
        @Index(name="idx_preventivos_empresa_fecha", columnList="empresa_id,proxima_fecha"),
        @Index(name="idx_preventivos_tecnico_activo", columnList="tecnico_id,activo"),
        @Index(name="idx_preventivos_orden_activa", columnList="orden_activa_id")
})
public class MantenimientoPreventivoEntity {
    @Id @Column(nullable=false,updatable=false) private UUID id;
    @Column(name="empresa_id",nullable=false,updatable=false) private UUID empresaId;
    @Column(name="maquina_id",nullable=false) private UUID maquinaId;
    @Column(name="tecnico_id",nullable=false) private UUID tecnicoId;
    @Column(name="creado_por_id",nullable=false,updatable=false) private UUID creadoPorId;
    @Column(nullable=false,length=150) private String nombre;
    @Column(nullable=false,length=4000) private String instrucciones;
    @Column(name="intervalo_dias",nullable=false) private int intervaloDias;
    @Column(name="proxima_fecha",nullable=false) private LocalDate proximaFecha;
    @Column(nullable=false) private boolean activo;
    @Column(name="orden_activa_id") private UUID ordenActivaId;
    @Column(name="ultimo_mantenimiento_at") private LocalDateTime ultimoMantenimientoAt;
    @Column(name="created_at",nullable=false,updatable=false) private LocalDateTime createdAt;
    @Column(name="updated_at",nullable=false) private LocalDateTime updatedAt;

    protected MantenimientoPreventivoEntity() {}
    public MantenimientoPreventivoEntity(UUID id, UUID empresaId, UUID maquinaId, UUID tecnicoId, UUID creadoPorId,
            String nombre, String instrucciones, int intervaloDias, LocalDate proximaFecha, boolean activo,
            UUID ordenActivaId, LocalDateTime ultimoMantenimientoAt, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id=id;this.empresaId=empresaId;this.maquinaId=maquinaId;this.tecnicoId=tecnicoId;this.creadoPorId=creadoPorId;
        this.nombre=nombre;this.instrucciones=instrucciones;this.intervaloDias=intervaloDias;this.proximaFecha=proximaFecha;
        this.activo=activo;this.ordenActivaId=ordenActivaId;this.ultimoMantenimientoAt=ultimoMantenimientoAt;
        this.createdAt=createdAt;this.updatedAt=updatedAt;
    }
    public UUID getId(){return id;} public UUID getEmpresaId(){return empresaId;} public UUID getMaquinaId(){return maquinaId;}
    public UUID getTecnicoId(){return tecnicoId;} public UUID getCreadoPorId(){return creadoPorId;} public String getNombre(){return nombre;}
    public String getInstrucciones(){return instrucciones;} public int getIntervaloDias(){return intervaloDias;}
    public LocalDate getProximaFecha(){return proximaFecha;} public boolean isActivo(){return activo;} public UUID getOrdenActivaId(){return ordenActivaId;}
    public LocalDateTime getUltimoMantenimientoAt(){return ultimoMantenimientoAt;} public LocalDateTime getCreatedAt(){return createdAt;}
    public LocalDateTime getUpdatedAt(){return updatedAt;}
}
