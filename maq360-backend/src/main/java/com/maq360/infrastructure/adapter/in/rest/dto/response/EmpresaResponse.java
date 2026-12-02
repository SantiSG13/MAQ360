package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.Empresa;

import java.time.LocalDateTime;
import java.util.UUID;

public record EmpresaResponse(
        UUID id,
        String nombre,
        String nit,
        String telefono,
        String direccion,
        boolean activa,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static EmpresaResponse fromDomain(Empresa empresa) {
        if (empresa == null) {
            return null;
        }
        return new EmpresaResponse(
                empresa.getId(),
                empresa.getNombre(),
                empresa.getNit(),
                empresa.getTelefono(),
                empresa.getDireccion(),
                empresa.isActiva(),
                empresa.getCreatedAt(),
                empresa.getUpdatedAt()
        );
    }
}
