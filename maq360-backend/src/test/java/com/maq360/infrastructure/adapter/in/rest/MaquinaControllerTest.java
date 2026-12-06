package com.maq360.infrastructure.adapter.in.rest;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.maq360.domain.exception.CodigoInternoDuplicadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;
import com.maq360.domain.model.Maquina;
import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.model.OrdenTrabajo;
import com.maq360.domain.model.TipoOrdenTrabajo;
import com.maq360.domain.model.PrioridadOrdenTrabajo;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.infrastructure.adapter.out.persistence.ProgramacionOperadorEntity;
import com.maq360.infrastructure.adapter.out.persistence.SpringDataOrdenTrabajoRepository;
import com.maq360.infrastructure.adapter.out.persistence.SpringDataProgramacionOperadorRepository;
import com.maq360.infrastructure.security.AccesoMaquinaria;
import java.util.Optional;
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
@WebMvcTest({MaquinaController.class, OrdenTrabajoController.class})
@Import({MaquinaRestMapper.class, SecurityConfig.class, AccesoMaquinaria.class})
@MockitoBean(types = {EmpresaRepositoryPort.class, EliminarMaquinaUseCase.class})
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

    @MockitoBean private SpringDataOrdenTrabajoRepository ordenes;
    @MockitoBean private SpringDataProgramacionOperadorRepository programaciones;
    @MockitoBean private GestionarOrdenesTrabajoUseCase gestionarOrdenes;
    @MockitoBean private UsuarioRepositoryPort usuarios;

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
    void deberiaConsultarInventarioComoJefe() throws Exception {
        when(consultarMaquinaUseCase.listarPorEmpresa(empresaId)).thenReturn(List.of(maquinaEjemplo));

        mockMvc.perform(get("/api/v1/maquinas")
                        .with(authentication(authComo(RolUsuario.ADMINISTRADOR))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data[0].codigoInterno").value("TOR-001"));
    }

    @Test
    void deberiaConsultarMaquinaPorIdYRetornar200() throws Exception {
        var auth = authComo(RolUsuario.TECNICO);
        var principal = (UsuarioPrincipal) auth.getPrincipal();
        when(ordenes.existsByEmpresaIdAndMaquinaIdAndAsignadoAId(empresaId, maquinaEjemplo.getId(), principal.id())).thenReturn(true);
        when(consultarMaquinaUseCase.buscarPorId(maquinaEjemplo.getId(), empresaId)).thenReturn(maquinaEjemplo);

        mockMvc.perform(get("/api/v1/maquinas/{id}", maquinaEjemplo.getId())
                        .with(authentication(auth)))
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
    @Test
    void inventarioRechazadoParaTecnicoYOperario() throws Exception {
        for (var rol : List.of(RolUsuario.TECNICO, RolUsuario.OPERARIO)) {
            mockMvc.perform(get("/api/v1/maquinas").with(authentication(authComo(rol))))
                    .andExpect(status().isForbidden());
        }
        verifyNoInteractions(consultarMaquinaUseCase);
    }

    @Test
    void empleadosNoConsultanMaquinasSinRelacion() throws Exception {
        for (var rol : List.of(RolUsuario.TECNICO, RolUsuario.OPERARIO)) {
            mockMvc.perform(get("/api/v1/maquinas/{id}", maquinaEjemplo.getId()).with(authentication(authComo(rol))))
                    .andExpect(status().isNotFound());
        }
        verifyNoInteractions(consultarMaquinaUseCase);
    }

    @Test
    void operarioConsultaAsignacionActualYMaquinaDeReporteHistorico() throws Exception {
        var auth = authComo(RolUsuario.OPERARIO);
        var id = ((UsuarioPrincipal) auth.getPrincipal()).id();
        var maquina = maquinaEjemplo.getId();
        when(consultarMaquinaUseCase.buscarPorId(maquina, empresaId)).thenReturn(maquinaEjemplo);
        when(programaciones.findByEmpresaIdAndOperadorId(empresaId, id)).thenReturn(Optional.of(horario(id)), Optional.empty());
        when(ordenes.existsByEmpresaIdAndMaquinaIdAndCreadoPorId(empresaId, maquina, id)).thenReturn(true);

        for (int consulta = 0; consulta < 2; consulta++) {
            mockMvc.perform(get("/api/v1/maquinas/{id}", maquina).with(authentication(auth)))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void vinculoHistoricoNoOtorgaAccesoFueraDeLaEmpresa() throws Exception {
        var auth = authComo(RolUsuario.TECNICO);
        var id = ((UsuarioPrincipal) auth.getPrincipal()).id();
        var maquina = maquinaEjemplo.getId();
        when(ordenes.existsByEmpresaIdAndMaquinaIdAndAsignadoAId(empresaId, maquina, id)).thenReturn(true);
        when(consultarMaquinaUseCase.buscarPorId(maquina, empresaId)).thenThrow(new MaquinaNoEncontradaException(maquina));

        mockMvc.perform(get("/api/v1/maquinas/{id}", maquina).with(authentication(auth)))
                .andExpect(status().isNotFound());
    }

    @Test
    void soloOperarioConAsignacionActualPuedeCrearReporte() throws Exception {
        var auth = authComo(RolUsuario.OPERARIO);
        var id = ((UsuarioPrincipal) auth.getPrincipal()).id();
        var maquina = maquinaEjemplo.getId();
        var payload = """
                {"maquinaId":"%s","titulo":"Vibración","descripcion":"Aumentó durante el turno"}
                """.formatted(maquina);

        for (var quien : List.of(auth, authComo(RolUsuario.TECNICO), authComo(RolUsuario.ADMINISTRADOR))) {
            mockMvc.perform(post("/api/v1/ordenes/reportes").with(authentication(quien))
                            .contentType(MediaType.APPLICATION_JSON).content(payload))
                    .andExpect(status().isForbidden());
        }
        verifyNoInteractions(gestionarOrdenes);

        when(programaciones.findByEmpresaIdAndOperadorId(empresaId, id)).thenReturn(Optional.of(horario(id)));
        var orden = OrdenTrabajo.crear(empresaId, maquina, null, id, TipoOrdenTrabajo.REPORTE_FALLA,
                "Vibración", "Aumentó durante el turno", PrioridadOrdenTrabajo.ALTA, null, null);
        when(gestionarOrdenes.reportarFalla(new GestionarOrdenesTrabajoUseCase.ReportarFallaCommand(
                empresaId, id, maquina, "Vibración", "Aumentó durante el turno", null))).thenReturn(orden);

        mockMvc.perform(post("/api/v1/ordenes/reportes").with(authentication(auth))
                        .contentType(MediaType.APPLICATION_JSON).content(payload))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.creadoPorId").value(id.toString()));
    }

    @Test
    void jwtDeOperarioInactivoNoPermiteConsulta() throws Exception {
        var usuario = Usuario.crearUsuarioEmpresa(empresaId, "Operario de prueba", "operario@example.test", "hash-de-prueba", RolUsuario.OPERARIO);
        usuario.desactivar();
        when(jwtTokenProviderAdapter.extraerPrincipal("token-de-prueba"))
                .thenReturn(new UsuarioPrincipal(usuario.getId(), empresaId, usuario.getEmail(), RolUsuario.OPERARIO));
        when(usuarios.buscarPorId(usuario.getId())).thenReturn(Optional.of(usuario));

        mockMvc.perform(get("/api/v1/maquinas/{id}", maquinaEjemplo.getId())
                        .header("Authorization", "Bearer token-de-prueba"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(programaciones, ordenes, consultarMaquinaUseCase);
    }

    private ProgramacionOperadorEntity horario(UUID operador) {
        return new ProgramacionOperadorEntity(UUID.randomUUID(), empresaId, operador, maquinaEjemplo.getId(),
                "MAÑANA", "06:00", "14:00", "Lunes a viernes", null, null, java.time.LocalDateTime.now());
    }
}
