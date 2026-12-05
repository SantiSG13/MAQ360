package com.maq360.application.service;

import com.maq360.domain.exception.UsuarioNoEncontradoException;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.GestionarUsuariosPlataformaUseCase;
import com.maq360.domain.port.out.UsuarioRepositoryPort;

import java.util.Objects;
import java.util.UUID;

public class UsuariosPlataformaService implements GestionarUsuariosPlataformaUseCase {
    private final UsuarioRepositoryPort usuarios;
    private final EstadoCuentaService estadoCuenta;

    public UsuariosPlataformaService(UsuarioRepositoryPort usuarios, EstadoCuentaService estadoCuenta) {
        this.usuarios = Objects.requireNonNull(usuarios);
        this.estadoCuenta = Objects.requireNonNull(estadoCuenta);
    }

    @Override
    public java.util.List<Usuario> listarTodos() {
        return usuarios.listarTodos();
    }

    @Override
    public Usuario cambiarEstado(UUID usuarioId, boolean activo, UUID actorId) {
        if (usuarioId == null || actorId == null) throw new IllegalArgumentException("Usuario y actor son obligatorios.");
        if (actorId.equals(usuarioId) && !activo) throw new IllegalArgumentException("No puedes desactivar tu propia cuenta.");
        Usuario usuario = usuarios.buscarParaActualizar(usuarioId).orElseThrow(() -> new UsuarioNoEncontradoException(usuarioId));
        estadoCuenta.aplicar(usuario, activo);
        return usuarios.guardar(usuario);
    }
}
