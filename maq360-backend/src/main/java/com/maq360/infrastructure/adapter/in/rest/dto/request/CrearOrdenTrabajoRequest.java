package com.maq360.infrastructure.adapter.in.rest.dto.request;

import com.maq360.domain.model.PrioridadOrdenTrabajo;
import com.maq360.domain.model.TipoOrdenTrabajo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public record CrearOrdenTrabajoRequest(
        UUID maquinaId,
        @NotNull UUID empleadoId,
        @NotNull TipoOrdenTrabajo tipo,
        @NotBlank @Size(max = 150) String titulo,
        @NotBlank @Size(max = 4000) String descripcion,
        PrioridadOrdenTrabajo prioridad,
        LocalDate fechaInicio,
        LocalDate fechaLimite
) {}
