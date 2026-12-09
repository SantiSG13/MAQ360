package com.maq360.domain.model;

import java.time.LocalDateTime;
import java.util.UUID;

/** Metadatos del único informe de una orden. No contiene copias del reporte original. */
public record SeguimientoMantenimiento(long version, LocalDateTime inicioReal, LocalDateTime enviadoAt,
        String resultado, String pendientes, UUID revisorId, LocalDateTime revisadoAt, String historialRevision) {
    public static SeguimientoMantenimiento vacio() {
        return new SeguimientoMantenimiento(0, null, null, null, null, null, null, null);
    }
}
