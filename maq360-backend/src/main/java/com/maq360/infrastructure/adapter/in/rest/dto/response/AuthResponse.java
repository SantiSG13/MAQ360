package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.port.in.AuthUseCase.AuthResult;

public record AuthResponse(
        String token,
        UsuarioResponse usuario,
        EmpresaResponse empresa
) {
    public static AuthResponse fromResult(AuthResult result) {
        return new AuthResponse(
                result.token(),
                UsuarioResponse.fromDomain(result.usuario()),
                EmpresaResponse.fromDomain(result.empresa())
        );
    }
}
