package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO de salida que expone la información de una máquina en la API REST.
 * Evita exponer directamente la clase interna del dominio.
 */
public record MaquinaResponse(
        UUID id,
        UUID empresaId,
        String codigoInterno,
        String nombre,
        String marca,
        String modelo,
        String numeroSerie,
        Integer anioFabricacion,
        String ubicacion,
        LocalDate fechaAdquisicion,
        String descripcion,
        EstadoOperativo estadoOperativo,
        Criticidad criticidad,
        UUID identificadorPublicoQR,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
