package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;

import java.util.UUID;

/**
 * DTO público para el Pasaporte Digital de una máquina (consulta vía código QR).
 * Por seguridad, omite identificadores internos (id, empresaId) y datos administrativos.
 */
public record MaquinaPasaporteResponse(
        String codigoInterno,
        String nombre,
        String marca,
        String modelo,
        String numeroSerie,
        Integer anioFabricacion,
        String ubicacion,
        String descripcion,
        EstadoOperativo estadoOperativo,
        Criticidad criticidad,
        UUID identificadorPublicoQR
) {
}
