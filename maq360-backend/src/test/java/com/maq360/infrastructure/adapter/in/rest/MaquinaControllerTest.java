package com.maq360.infrastructure.adapter.in.rest;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.maq360.domain.exception.CodigoInternoDuplicadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;
import com.maq360.domain.model.Maquina;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.port.in.ActualizarMaquinaUseCase;
import com.maq360.domain.port.in.CambiarEstadoMaquinaUseCase;
import com.maq360.domain.port.in.ConsultarMaquinaUseCase;
import com.maq360.domain.port.in.EliminarMaquinaUseCase;
import com.maq360.domain.port.in.RegistrarMaquinaUseCase;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import com.maq360.infrastructure.adapter.in.rest.dto.request.ActualizarMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.CambiarEstadoMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.RegistrarMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.mapper.MaquinaRestMapper;
import com.maq360.infrastructure.config.SecurityConfig;
import com.maq360.infrastructure.security.JwtTokenProviderAdapter;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Pruebas de capa web para MaquinaController con Spring Security y control de roles.
 */
@WebMvcTest(MaquinaController.class)
@Import({MaquinaRestMapper.class, SecurityConfig.class})
@MockitoBean(types = {UsuarioRepositoryPort.class, EmpresaRepositoryPort.class, EliminarMaquinaUseCase.class})
class MaquinaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private JwtTokenProviderAdapter jwtTokenProviderAdapter;

    @MockitoBean
    private RegistrarMaquinaUseCase registrarMaquinaUseCase;

    @MockitoBean
    private ConsultarMaquinaUseCase consultarMaquinaUseCase;

    @MockitoBean
    private ActualizarMaquinaUseCase actualizarMaquinaUseCase;

    @MockitoBean
    private CambiarEstadoMaquinaUseCase cambiarEstadoMaquinaUseCase;

    private UUID empresaId;
    private Maquina maquinaEjemplo;

    @BeforeEach
    void setUp() {
        empresaId = UUID.randomUUID();
        maquinaEjemplo = Maquina.crear(
                empresaId,
                "TOR-001",
                "Torno Paralelo CNC",
                "Haas",
                "ST-10",
                "SN-88412",
                2022,
                "Nave A",
                LocalDate.of(2023, 3, 10),
                "Torno de precisión",
                EstadoOperativo.OPERATIVA,
                Criticidad.ALTA
        );
    }

    private Authentication authComo(RolUsuario rol) {
        var principal = new UsuarioPrincipal(UUID.randomUUID(), empresaId, "user@empresa.com", rol);
        return new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + rol.name()))
        );
    }

    @Test
    void deberiaRegistrarMaquinaComoJefeYRetornar201() throws Exception {
        var request = new RegistrarMaquinaRequest(
                "TOR-001", "Torno Paralelo CNC", "Haas", "ST-10",
                "SN-88412", 2022, "Nave A", LocalDate.of(2023, 3, 10),
                "Torno de precisión", EstadoOperativo.OPERATIVA, Criticidad.ALTA
        );

        when(registrarMaquinaUseCase.registrar(any())).thenReturn(maquinaEjemplo);

        mockMvc.perform(post("/api/v1/maquinas")
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value(201))
                .andExpect(jsonPath("$.data.codigoInterno").value("TOR-001"))
                .andExpect(jsonPath("$.data.identificadorPublicoQR").exists());
    }

    @Test
    void deberiaImpedirQueOperarioRegistreMaquinaYRetornar403() throws Exception {
        var request = new RegistrarMaquinaRequest(
                "TOR-001", "Torno Paralelo CNC", "Haas", "ST-10",
                null, 2022, "Nave A", null, null, null, null
        );

        mockMvc.perform(post("/api/v1/maquinas")
                        .with(authentication(authComo(RolUsuario.OPERARIO)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void deberiaConsultarTodasLasMaquinasComoOperarioYRetornar200() throws Exception {
        when(consultarMaquinaUseCase.listarPorEmpresa(empresaId)).thenReturn(List.of(maquinaEjemplo));

        mockMvc.perform(get("/api/v1/maquinas")
                        .with(authentication(authComo(RolUsuario.OPERARIO))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data[0].codigoInterno").value("TOR-001"));
    }

    @Test
    void deberiaConsultarMaquinaPorIdYRetornar200() throws Exception {
        when(consultarMaquinaUseCase.buscarPorId(maquinaEjemplo.getId(), empresaId)).thenReturn(maquinaEjemplo);

        mockMvc.perform(get("/api/v1/maquinas/{id}", maquinaEjemplo.getId())
                        .with(authentication(authComo(RolUsuario.TECNICO))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.marca").value("Haas"));
    }

    @Test
    void deberiaActualizarDatosComoJefeYRetornar200() throws Exception {
        var request = new ActualizarMaquinaRequest(
                "TOR-001", "Torno Actualizado", "Haas", "ST-10",
                "SN-88412", 2022, "Nave B", LocalDate.of(2023, 3, 10),
                "Reubicado", Criticidad.MEDIA
        );

        maquinaEjemplo.actualizarDatosGenerales(
                "TOR-001", "Torno Actualizado", "Haas", "ST-10",
                "SN-88412", 2022, "Nave B", LocalDate.of(2023, 3, 10),
                "Reubicado", Criticidad.MEDIA
        );

        when(actualizarMaquinaUseCase.actualizar(any())).thenReturn(maquinaEjemplo);

        mockMvc.perform(put("/api/v1/maquinas/{id}", maquinaEjemplo.getId())
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nombre").value("Torno Actualizado"));
    }

    @Test
    void deberiaReservarElCambioDeEstadoOperativoAlAdministrador() throws Exception {
        var request = new CambiarEstadoMaquinaRequest(EstadoOperativo.EN_MANTENIMIENTO);
        var body = objectMapper.writeValueAsString(request);

        mockMvc.perform(patch("/api/v1/maquinas/{id}/estado", maquinaEjemplo.getId())
                        .with(authentication(authComo(RolUsuario.TECNICO)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        verifyNoInteractions(cambiarEstadoMaquinaUseCase);

        maquinaEjemplo.ponerEnMantenimiento();

        when(cambiarEstadoMaquinaUseCase.cambiarEstado(
                eq(maquinaEjemplo.getId()), eq(empresaId), eq(EstadoOperativo.EN_MANTENIMIENTO)))
                .thenReturn(maquinaEjemplo);

        mockMvc.perform(patch("/api/v1/maquinas/{id}/estado", maquinaEjemplo.getId())
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.estadoOperativo").value("EN_MANTENIMIENTO"));
    }

    @Test
    void deberiaRetornar409CuandoCodigoInternoEstaDuplicado() throws Exception {
        var request = new RegistrarMaquinaRequest(
                "TOR-001", "Torno Paralelo CNC", "Haas", "ST-10",
                null, 2022, "Nave A", null, null, null, null
        );

        when(registrarMaquinaUseCase.registrar(any()))
                .thenThrow(new CodigoInternoDuplicadoException("TOR-001"));

        mockMvc.perform(post("/api/v1/maquinas")
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void deberiaRetornar404CuandoMaquinaNoExiste() throws Exception {
        UUID idInexistente = UUID.randomUUID();
        when(consultarMaquinaUseCase.buscarPorId(idInexistente, empresaId))
                .thenThrow(new MaquinaNoEncontradaException(idInexistente));

        mockMvc.perform(get("/api/v1/maquinas/{id}", idInexistente)
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deberiaRetornar400CuandoDatosSonInvalidos() throws Exception {
        var requestInvalido = new RegistrarMaquinaRequest(
                "", "", "Haas", "ST-10",
                null, 1800, "", null, null, null, null
        );

        mockMvc.perform(post("/api/v1/maquinas")
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestInvalido)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.codigoInterno").exists())
                .andExpect(jsonPath("$.fieldErrors.nombre").exists())
                .andExpect(jsonPath("$.fieldErrors.anioFabricacion").exists());
    }

    @Test
    void deberiaRetornar401CuandoNoEstaAutenticado() throws Exception {
        mockMvc.perform(get("/api/v1/maquinas"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void deberiaConsultarPasaporteDigitalPorQRSinAutenticacion() throws Exception {
        UUID qrId = maquinaEjemplo.getIdentificadorPublicoQR();
        when(consultarMaquinaUseCase.buscarPorIdentificadorPublicoQR(qrId)).thenReturn(maquinaEjemplo);

        mockMvc.perform(get("/api/v1/maquinas/qr/{qrId}", qrId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.codigoInterno").value("TOR-001"))
                .andExpect(jsonPath("$.data.id").doesNotExist())
                .andExpect(jsonPath("$.data.empresaId").doesNotExist());
    }
}
