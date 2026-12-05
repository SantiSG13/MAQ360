package com.maq360.infrastructure.adapter.in.rest.dto.request;

import com.maq360.domain.model.PrioridadOrdenTrabajo;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record ReportarFallaRequest(
        @NotNull UUID maquinaId,
        @NotBlank @Size(max = 150) String titulo,
        @NotBlank @Size(max = 4000) String descripcion,
        PrioridadOrdenTrabajo prioridad
) {}
