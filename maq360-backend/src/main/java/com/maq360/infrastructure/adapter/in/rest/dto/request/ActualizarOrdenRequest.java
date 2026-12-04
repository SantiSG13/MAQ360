package com.maq360.infrastructure.adapter.in.rest.dto.request;

import com.maq360.domain.model.EstadoOrdenTrabajo;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ActualizarOrdenRequest(@NotNull EstadoOrdenTrabajo estado, @Size(max = 4000) String informe,
                                     @Size(max = 4000) String materialesUsados) {}
