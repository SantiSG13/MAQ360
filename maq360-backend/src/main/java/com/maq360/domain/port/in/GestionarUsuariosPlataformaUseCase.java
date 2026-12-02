package com.maq360.domain.port.in;

import com.maq360.domain.model.Usuario;

import java.util.List;
import java.util.UUID;

public interface GestionarUsuariosPlataformaUseCase {
    List<Usuario> listarTodos();
    Usuario cambiarEstado(UUID usuarioId, boolean activo, UUID actorId);
}
