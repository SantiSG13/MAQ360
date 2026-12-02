package com.maq360.infrastructure.adapter.in.rest.dto.request;

import com.maq360.domain.model.EstadoOperativo;
import jakarta.validation.constraints.NotNull;

/**
 * DTO de entrada para cambiar el estado operativo de una máquina.
 */
public record CambiarEstadoMaquinaRequest(

        @NotNull(message = "El estado operativo es obligatorio")
        EstadoOperativo estadoOperativo
) {
}
