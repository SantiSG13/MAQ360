package com.maq360.infrastructure.adapter.in.rest.dto.request;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.UUID;

public record MantenimientoPreventivoRequest(
        @NotNull UUID maquinaId,
        @NotNull UUID tecnicoId,
        @NotBlank @Size(max=150) String nombre,
        @NotBlank @Size(max=4000) String instrucciones,
        @Min(1) @Max(3650) int intervaloDias,
        @NotNull LocalDate proximaFecha
) {}
