package com.maq360.infrastructure.adapter.in.rest;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.maq360.domain.exception.CredencialesInvalidasException;
import com.maq360.domain.model.Empresa;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.AuthUseCase;
import com.maq360.domain.port.in.AuthUseCase.AuthResult;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import com.maq360.infrastructure.adapter.in.rest.dto.request.LoginRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.RegistrarEmpresaRequest;
import com.maq360.infrastructure.config.SecurityConfig;
import com.maq360.infrastructure.security.JwtTokenProviderAdapter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
@MockitoBean(types = {UsuarioRepositoryPort.class, EmpresaRepositoryPort.class})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private JwtTokenProviderAdapter jwtTokenProviderAdapter;

    @MockitoBean
    private AuthUseCase authUseCase;

    @Test
    void deberiaRegistrarEmpresaYJefePublicamente() throws Exception {
        Empresa empresa = Empresa.crear("Industrias Alfa", "900123456-1", null, null);
        Usuario jefe = Usuario.crearUsuarioEmpresa(
                empresa.getId(), "Carlos Jefe", "carlos@alfa.com", "hash", RolUsuario.ADMINISTRADOR
        );

        when(authUseCase.registrarEmpresaYAdministrador(any()))
                .thenReturn(new AuthResult("jwt-123", jefe, empresa));

        var request = new RegistrarEmpresaRequest(
                "Industrias Alfa", "900123456-1", null, null,
                "Carlos Jefe", "carlos@alfa.com", "ClaveSegura123"
        );

        mockMvc.perform(post("/api/v1/auth/registro-empresa")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.token").value("jwt-123"))
                .andExpect(jsonPath("$.data.usuario.rol").value("ADMINISTRADOR"))
                .andExpect(jsonPath("$.data.empresa.nombre").value("Industrias Alfa"));
    }

    @Test
    void deberiaRetornar401CuandoCredencialesSonInvalidas() throws Exception {
        when(authUseCase.iniciarSesion(any()))
                .thenThrow(new CredencialesInvalidasException("Correo o contraseña incorrectos."));

        var request = new LoginRequest("carlos@alfa.com", "ClaveMala123");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }
}
