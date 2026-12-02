package com.maq360.infrastructure.adapter.in.rest.dto.request;

import jakarta.validation.constraints.NotNull;

public record CambiarEstadoActivoRequest(

        @NotNull(message = "El estado activo es obligatorio")
        Boolean activo
) {
}
