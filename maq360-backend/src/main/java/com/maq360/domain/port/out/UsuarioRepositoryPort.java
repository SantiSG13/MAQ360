package com.maq360.domain.port.out;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Puerto de Salida: Repositorio de Usuarios.
 */
public interface UsuarioRepositoryPort {

    Usuario guardar(Usuario usuario);

    Optional<Usuario> buscarPorId(UUID id);
    Optional<Usuario> buscarParaActualizar(UUID id);

    Optional<Usuario> buscarPorEmail(String email);

    List<Usuario> listarPorEmpresa(UUID empresaId);

    List<Usuario> listarTodos();

    long contar();

    boolean existePorEmail(String email);

    boolean existePorRol(RolUsuario rol);
}
