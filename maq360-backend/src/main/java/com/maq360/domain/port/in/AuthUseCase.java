package com.maq360.domain.port.in;

import com.maq360.domain.model.Empresa;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;

import java.util.UUID;

/**
 * Puerto de Entrada: Casos de uso de autenticación y registro de empresa.
 */
public interface AuthUseCase {

    AuthResult registrarEmpresaYAdministrador(RegistrarEmpresaCommand command);

    Usuario solicitarAccesoEmpleado(RegistroEmpleadoCommand command);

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

    record RegistroEmpleadoCommand(
            String nitEmpresa,
            String nombreCompleto,
            String email,
            String password,
            com.maq360.domain.model.RolUsuario rol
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
