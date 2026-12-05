package com.maq360.application.service;

import com.maq360.domain.exception.EmailDuplicadoException;
import com.maq360.domain.exception.UsuarioNoEncontradoException;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.GestionarUsuariosUseCase;
import com.maq360.domain.port.out.PasswordEncoderPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Servicio de Aplicación: Gestión de empleados de una empresa (OPERARIO y TECNICO).
 */
public class UsuarioService implements GestionarUsuariosUseCase {

    private final UsuarioRepositoryPort usuarioRepository;
    private final PasswordEncoderPort passwordEncoder;
    private final EstadoCuentaService estadoCuenta;

    public UsuarioService(
            UsuarioRepositoryPort usuarioRepository,
            PasswordEncoderPort passwordEncoder, EstadoCuentaService estadoCuenta
    ) {
        this.usuarioRepository = Objects.requireNonNull(usuarioRepository);
        this.passwordEncoder = Objects.requireNonNull(passwordEncoder);
        this.estadoCuenta = Objects.requireNonNull(estadoCuenta);
    }

    @Override
    public Usuario crearEmpleado(CrearEmpleadoCommand command) {
        Objects.requireNonNull(command, "Los datos del empleado son obligatorios.");

        if (command.rol() != RolUsuario.OPERARIO && command.rol() != RolUsuario.TECNICO) {
            throw new IllegalArgumentException("Solo se pueden registrar empleados con rol OPERARIO o TECNICO.");
        }
        if (command.password() == null || command.password().length() < 8) {
            throw new IllegalArgumentException("La contraseña debe tener al menos 8 caracteres.");
        }

        String passwordHash = passwordEncoder.encode(command.password());
        Usuario empleado = Usuario.crearUsuarioEmpresa(
                command.empresaId(),
                command.nombreCompleto(),
                command.email(),
                passwordHash,
                command.rol()
        );

        if (usuarioRepository.existePorEmail(empleado.getEmail())) {
            throw new EmailDuplicadoException(empleado.getEmail());
        }

        return usuarioRepository.guardar(empleado);
    }

    @Override
    public List<Usuario> listarPorEmpresa(UUID empresaId) {
        Objects.requireNonNull(empresaId, "El identificador de empresa es obligatorio.");
        return usuarioRepository.listarPorEmpresa(empresaId);
    }

    @Override
    public Usuario cambiarEstado(UUID usuarioId, UUID empresaId, UUID actorId, boolean activo) {
        Objects.requireNonNull(usuarioId, "El identificador del usuario es obligatorio.");
        Objects.requireNonNull(empresaId, "El identificador de la empresa es obligatorio.");

        if (usuarioId.equals(actorId) && !activo) {
            throw new IllegalArgumentException("No puedes desactivar tu propia cuenta de jefe.");
        }

        Usuario usuario = usuarioRepository.buscarParaActualizar(usuarioId)
                .filter(u -> empresaId.equals(u.getEmpresaId()))
                .orElseThrow(() -> new UsuarioNoEncontradoException(usuarioId));

        estadoCuenta.aplicar(usuario, activo);

        return usuarioRepository.guardar(usuario);
    }
}
