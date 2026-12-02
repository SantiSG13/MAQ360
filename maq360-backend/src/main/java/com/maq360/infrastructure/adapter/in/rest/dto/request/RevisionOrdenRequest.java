package com.maq360.infrastructure.adapter.in.rest.dto.request;

import jakarta.validation.constraints.Size;
public record RevisionOrdenRequest(boolean aprobado, @Size(max = 4000) String comentario) {}
