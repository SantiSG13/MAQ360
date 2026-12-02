package com.maq360.infrastructure.security;

import com.maq360.domain.model.RolUsuario;

import java.util.UUID;

/**
 * Representación ligera del usuario autenticado almacenada en el SecurityContext.
 */
public record UsuarioPrincipal(
        UUID id,
        UUID empresaId,
        String email,
        RolUsuario rol
) {
}
