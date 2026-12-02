package com.maq360.domain.port.in;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;

import java.util.List;
import java.util.UUID;

/**
 * Puerto de Entrada: Gestión de empleados (OPERARIO y TECNICO) por parte del ADMINISTRADOR.
 */
public interface GestionarUsuariosUseCase {

    Usuario crearEmpleado(CrearEmpleadoCommand command);

    List<Usuario> listarPorEmpresa(UUID empresaId);

    Usuario cambiarEstado(UUID usuarioId, UUID empresaId, UUID actorId, boolean activo);

    record CrearEmpleadoCommand(
            UUID empresaId,
            String nombreCompleto,
            String email,
            String password,
            RolUsuario rol
    ) {
    }
}
