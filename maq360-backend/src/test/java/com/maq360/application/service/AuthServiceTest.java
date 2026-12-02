package com.maq360.application.service;

import com.maq360.domain.exception.AccesoDenegadoException;
import com.maq360.domain.exception.CredencialesInvalidasException;
import com.maq360.domain.exception.EmailDuplicadoException;
import com.maq360.domain.exception.NitDuplicadoException;
import com.maq360.domain.model.Empresa;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.AuthUseCase.LoginCommand;
import com.maq360.domain.port.in.AuthUseCase.RegistrarEmpresaCommand;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.PasswordEncoderPort;
import com.maq360.domain.port.out.TokenProviderPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private EmpresaRepositoryPort empresaRepository;

    @Mock
    private UsuarioRepositoryPort usuarioRepository;

    @Mock
    private PasswordEncoderPort passwordEncoder;

    @Mock
    private TokenProviderPort tokenProvider;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(empresaRepository, usuarioRepository, passwordEncoder, tokenProvider);
    }

    @Test
    void deberiaRegistrarEmpresaYJefeExitosamente() {
        var command = new RegistrarEmpresaCommand(
                "Industrias Alfa", "900123456-1", "3001112233", "Calle 10",
                "Carlos Jefe", "carlos@alfa.com", "ClaveSegura123"
        );

        when(empresaRepository.existePorNit("900123456-1")).thenReturn(false);
        when(usuarioRepository.existePorEmail("carlos@alfa.com")).thenReturn(false);
        when(passwordEncoder.encode("ClaveSegura123")).thenReturn("$2a$10$hash");
        when(empresaRepository.guardar(any(Empresa.class))).thenAnswer(inv -> inv.getArgument(0));
        when(usuarioRepository.guardar(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));
        when(tokenProvider.generarToken(any(Usuario.class))).thenReturn("jwt-token-ejemplo");

        var resultado = authService.registrarEmpresaYAdministrador(command);

        assertEquals("jwt-token-ejemplo", resultado.token());
        assertEquals(RolUsuario.ADMINISTRADOR, resultado.usuario().getRol());
        assertEquals(resultado.empresa().getId(), resultado.usuario().getEmpresaId());
    }

    @Test
    void deberiaRechazarNitDuplicado() {
        var command = new RegistrarEmpresaCommand(
                "Industrias Alfa", "900123456-1", null, null,
                "Carlos Jefe", "carlos@alfa.com", "ClaveSegura123"
        );

        when(empresaRepository.existePorNit("900123456-1")).thenReturn(true);

        assertThrows(NitDuplicadoException.class, () -> authService.registrarEmpresaYAdministrador(command));
        verify(empresaRepository, never()).guardar(any());
    }

    @Test
    void deberiaRechazarEmailDuplicado() {
        var command = new RegistrarEmpresaCommand(
                "Industrias Alfa", "900123456-1", null, null,
                "Carlos Jefe", "carlos@alfa.com", "ClaveSegura123"
        );

        when(empresaRepository.existePorNit("900123456-1")).thenReturn(false);
        when(passwordEncoder.encode("ClaveSegura123")).thenReturn("$2a$10$hash");
        when(usuarioRepository.existePorEmail("carlos@alfa.com")).thenReturn(true);

        assertThrows(EmailDuplicadoException.class, () -> authService.registrarEmpresaYAdministrador(command));
        verify(usuarioRepository, never()).guardar(any());
    }

    @Test
    void deberiaRechazarLoginSiEmpresaEstaInactiva() {
        Empresa empresa = Empresa.crear("Alfa", "900123", null, null);
        empresa.desactivar();
        Usuario jefe = Usuario.crearUsuarioEmpresa(
                empresa.getId(), "Carlos", "carlos@alfa.com", "$2a$10$hash", RolUsuario.ADMINISTRADOR
        );

        when(usuarioRepository.buscarPorEmail("carlos@alfa.com")).thenReturn(Optional.of(jefe));
        when(passwordEncoder.matches("Clave1234", "$2a$10$hash")).thenReturn(true);
        when(empresaRepository.buscarPorId(empresa.getId())).thenReturn(Optional.of(empresa));

        assertThrows(
                AccesoDenegadoException.class,
                () -> authService.iniciarSesion(new LoginCommand("carlos@alfa.com", "Clave1234"))
        );
    }

    @Test
    void deberiaRechazarLoginConPasswordIncorrecta() {
        Usuario admin = Usuario.crearSuperAdmin("Admin", "admin@maq360.com", "$2a$10$hash");
        when(usuarioRepository.buscarPorEmail("admin@maq360.com")).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches("Incorrecta", "$2a$10$hash")).thenReturn(false);

        assertThrows(
                CredencialesInvalidasException.class,
                () -> authService.iniciarSesion(new LoginCommand("admin@maq360.com", "Incorrecta"))
        );
    }
}
