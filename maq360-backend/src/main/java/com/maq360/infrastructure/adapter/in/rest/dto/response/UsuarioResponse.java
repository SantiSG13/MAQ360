package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO de salida para usuario. Omite passwordHash por seguridad.
 */
public record UsuarioResponse(
        UUID id,
        UUID empresaId,
        String nombreCompleto,
        String email,
        RolUsuario rol,
        boolean activo,
        LocalDateTime createdAt
) {
    public static UsuarioResponse fromDomain(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getEmpresaId(),
                usuario.getNombreCompleto(),
                usuario.getEmail(),
                usuario.getRol(),
                usuario.isActivo(),
                usuario.getCreatedAt()
        );
    }
}
