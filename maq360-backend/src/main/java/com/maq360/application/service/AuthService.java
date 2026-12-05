package com.maq360.application.service;

import com.maq360.domain.exception.AccesoDenegadoException;
import com.maq360.domain.exception.CredencialesInvalidasException;
import com.maq360.domain.exception.EmailDuplicadoException;
import com.maq360.domain.exception.EmpresaNoEncontradaException;
import com.maq360.domain.exception.NitDuplicadoException;
import com.maq360.domain.exception.UsuarioNoEncontradoException;
import com.maq360.domain.model.Empresa;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.AuthUseCase;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.PasswordEncoderPort;
import com.maq360.domain.port.out.TokenProviderPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;

import java.util.Objects;
import java.util.UUID;

/**
 * Servicio de Aplicación: Autenticación y registro de empresas.
 * Es Java puro (sin anotaciones de Spring).
 */
public class AuthService implements AuthUseCase {

    private final EmpresaRepositoryPort empresaRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final PasswordEncoderPort passwordEncoder;
    private final TokenProviderPort tokenProvider;

    public AuthService(
            EmpresaRepositoryPort empresaRepository,
            UsuarioRepositoryPort usuarioRepository,
            PasswordEncoderPort passwordEncoder,
            TokenProviderPort tokenProvider
    ) {
        this.empresaRepository = Objects.requireNonNull(empresaRepository);
        this.usuarioRepository = Objects.requireNonNull(usuarioRepository);
        this.passwordEncoder = Objects.requireNonNull(passwordEncoder);
        this.tokenProvider = Objects.requireNonNull(tokenProvider);
    }

    @Override
    public AuthResult registrarEmpresaYAdministrador(RegistrarEmpresaCommand command) {
        Objects.requireNonNull(command, "Los datos de registro son obligatorios.");
        validarPasswordSegura(command.password());

        Empresa nuevaEmpresa = Empresa.crear(
                command.nombreEmpresa(),
                command.nit(),
                command.telefono(),
                command.direccion()
        );

        if (empresaRepository.existePorNit(nuevaEmpresa.getNit())) {
            throw new NitDuplicadoException(nuevaEmpresa.getNit());
        }

        String passwordHash = passwordEncoder.encode(command.password());
        Usuario nuevoAdministrador = Usuario.crearUsuarioEmpresa(
                nuevaEmpresa.getId(),
                command.nombreAdministrador(),
                command.email(),
                passwordHash,
                RolUsuario.ADMINISTRADOR
        );

        if (usuarioRepository.existePorEmail(nuevoAdministrador.getEmail())) {
            throw new EmailDuplicadoException(nuevoAdministrador.getEmail());
        }

        Empresa empresaGuardada = empresaRepository.guardar(nuevaEmpresa);
        Usuario administradorGuardado = usuarioRepository.guardar(nuevoAdministrador);
        String token = tokenProvider.generarToken(administradorGuardado);

        return new AuthResult(token, administradorGuardado, empresaGuardada);
    }

    @Override
    public Usuario solicitarAccesoEmpleado(RegistroEmpleadoCommand command) {
        Objects.requireNonNull(command, "Los datos de registro son obligatorios.");
        validarPasswordSegura(command.password());
        if (command.rol() != RolUsuario.OPERARIO && command.rol() != RolUsuario.TECNICO) {
            throw new IllegalArgumentException("Selecciona el rol de operario o técnico.");
        }

        String nit = command.nitEmpresa() == null ? "" : command.nitEmpresa().trim();
        Empresa empresa = empresaRepository.buscarPorNit(nit)
                .filter(Empresa::isActiva)
                .orElseThrow(() -> new IllegalArgumentException("No encontramos una empresa activa con ese NIT."));

        Usuario solicitud = Usuario.crearSolicitudUsuarioEmpresa(
                empresa.getId(),
                command.nombreCompleto(),
                command.email(),
                passwordEncoder.encode(command.password()),
                command.rol()
        );
        if (usuarioRepository.existePorEmail(solicitud.getEmail())) {
            throw new EmailDuplicadoException(solicitud.getEmail());
        }
        return usuarioRepository.guardar(solicitud);
    }

    @Override
    public AuthResult iniciarSesion(LoginCommand command) {
        Objects.requireNonNull(command, "Las credenciales son obligatorias.");
        if (command.email() == null || command.email().isBlank()
                || command.password() == null || command.password().isBlank()) {
            throw new CredencialesInvalidasException("Debe ingresar correo electrónico y contraseña.");
        }

        Usuario usuario = usuarioRepository.buscarPorEmail(command.email())
                .orElseThrow(() -> new CredencialesInvalidasException("Correo o contraseña incorrectos."));

        if (!passwordEncoder.matches(command.password(), usuario.getPasswordHash())) {
            throw new CredencialesInvalidasException("Correo o contraseña incorrectos.");
        }

        if (!usuario.isActivo()) {
            throw new AccesoDenegadoException("Tu usuario se encuentra desactivado. Contacta al administrador.");
        }

        Empresa empresa = null;
        if (usuario.getEmpresaId() != null) {
            empresa = empresaRepository.buscarPorId(usuario.getEmpresaId())
                    .orElseThrow(() -> new EmpresaNoEncontradaException(usuario.getEmpresaId()));

            if (!empresa.isActiva()) {
                throw new AccesoDenegadoException("La empresa asociada se encuentra suspendida o inactiva.");
            }
        }

        String token = tokenProvider.generarToken(usuario);
        return new AuthResult(token, usuario, empresa);
    }

    @Override
    public UsuarioPerfilResult obtenerUsuarioActual(UUID usuarioId) {
        Objects.requireNonNull(usuarioId, "El identificador de usuario es obligatorio.");

        Usuario usuario = usuarioRepository.buscarPorId(usuarioId)
                .orElseThrow(() -> new UsuarioNoEncontradoException(usuarioId));

        Empresa empresa = null;
        if (usuario.getEmpresaId() != null) {
            empresa = empresaRepository.buscarPorId(usuario.getEmpresaId()).orElse(null);
        }

        return new UsuarioPerfilResult(usuario, empresa);
    }

    private void validarPasswordSegura(String password) {
        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException("La contraseña debe tener al menos 8 caracteres.");
        }
    }
}
