package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.SeguimientoMantenimiento;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Embeddable
public class SeguimientoMantenimientoEmbebido {
    @Column(name="informe_version", nullable=false) private long version;
    @Column(name="inicio_real") private LocalDateTime inicioReal;
    @Column(name="informe_enviado_at") private LocalDateTime enviadoAt;
    @Column(name="resultado_tecnico", length=20) private String resultado;
    @Column(name="actividades_pendientes", length=4000) private String pendientes;
    @Column(name="revisor_id") private UUID revisorId;
    @Column(name="informe_revisado_at") private LocalDateTime revisadoAt;
    @Column(name="historial_revision", columnDefinition="text") private String historialRevision;
    protected SeguimientoMantenimientoEmbebido() {}
    public SeguimientoMantenimientoEmbebido(SeguimientoMantenimiento s) {
        version=s.version(); inicioReal=s.inicioReal(); enviadoAt=s.enviadoAt(); resultado=s.resultado();
        pendientes=s.pendientes(); revisorId=s.revisorId(); revisadoAt=s.revisadoAt(); historialRevision=s.historialRevision();
    }
    public SeguimientoMantenimiento dominio() {
        return new SeguimientoMantenimiento(version,inicioReal,enviadoAt,resultado,pendientes,revisorId,revisadoAt,historialRevision);
    }
}
