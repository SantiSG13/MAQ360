package com.maq360.domain.port.in;

import com.maq360.domain.model.Empresa;
import com.maq360.domain.model.Usuario;

import java.util.UUID;

/**
 * Puerto de Entrada: Casos de uso de autenticación y registro de empresa.
 */
public interface AuthUseCase {

    AuthResult registrarEmpresaYAdministrador(RegistrarEmpresaCommand command);

    AuthResult iniciarSesion(LoginCommand command);

    UsuarioPerfilResult obtenerUsuarioActual(UUID usuarioId);

    record RegistrarEmpresaCommand(
            String nombreEmpresa,
            String nit,
            String telefono,
            String direccion,
            String nombreAdministrador,
            String email,
            String password
    ) {
    }

    record LoginCommand(
            String email,
            String password
    ) {
    }

    record AuthResult(
            String token,
            Usuario usuario,
            Empresa empresa
    ) {
    }

    record UsuarioPerfilResult(
            Usuario usuario,
            Empresa empresa
    ) {
    }
}
