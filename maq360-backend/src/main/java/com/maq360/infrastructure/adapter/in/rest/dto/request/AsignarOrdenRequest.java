package com.maq360.infrastructure.adapter.in.rest.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record AsignarOrdenRequest(@NotNull UUID empleadoId) {}
