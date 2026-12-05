package com.maq360.application.service;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.GestionarUsuariosUseCase.CrearEmpleadoCommand;
import com.maq360.domain.port.out.PasswordEncoderPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepositoryPort usuarioRepository;

    @Mock
    private PasswordEncoderPort passwordEncoder;

    private UsuarioService usuarioService;
    private UUID empresaId;

    @BeforeEach
    void setUp() {
        usuarioService = new UsuarioService(usuarioRepository, passwordEncoder,
                org.mockito.Mockito.mock(EstadoCuentaService.class));
        empresaId = UUID.randomUUID();
    }

    @Test
    void deberiaCrearOperarioYTecnicoCorrectamente() {
        when(passwordEncoder.encode("Clave1234")).thenReturn("$2a$10$hash");
        when(usuarioRepository.existePorEmail("luis@alfa.com")).thenReturn(false);
        when(usuarioRepository.guardar(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));

        Usuario operario = usuarioService.crearEmpleado(new CrearEmpleadoCommand(
                empresaId, "Luis Operario", "luis@alfa.com", "Clave1234", RolUsuario.OPERARIO
        ));

        assertEquals(RolUsuario.OPERARIO, operario.getRol());
        assertEquals(empresaId, operario.getEmpresaId());
    }

    @Test
    void deberiaImpedirCrearAdminSistemaDesdeGestionDeEmpleados() {
        assertThrows(
                IllegalArgumentException.class,
                () -> usuarioService.crearEmpleado(new CrearEmpleadoCommand(
                        empresaId, "Intruso", "intruso@alfa.com", "Clave1234", RolUsuario.SUPER_ADMIN
                ))
        );
    }

    @Test
    void deberiaImpedirQueJefeSeDesactiveASiMismo() {
        UUID jefeId = UUID.randomUUID();
        assertThrows(
                IllegalArgumentException.class,
                () -> usuarioService.cambiarEstado(jefeId, empresaId, jefeId, false)
        );
    }
}
