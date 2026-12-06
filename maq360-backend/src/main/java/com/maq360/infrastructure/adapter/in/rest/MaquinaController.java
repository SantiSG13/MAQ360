package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.model.Maquina;
import com.maq360.domain.port.in.ActualizarMaquinaUseCase;
import com.maq360.domain.port.in.CambiarEstadoMaquinaUseCase;
import com.maq360.domain.port.in.EliminarMaquinaUseCase;
import com.maq360.domain.port.in.ConsultarMaquinaUseCase;
import com.maq360.domain.port.in.RegistrarMaquinaUseCase;
import com.maq360.infrastructure.adapter.in.rest.dto.request.ActualizarMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.CambiarEstadoMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.RegistrarMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.MaquinaPasaporteResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.MaquinaResponse;
import com.maq360.infrastructure.adapter.in.rest.mapper.MaquinaRestMapper;
import com.maq360.infrastructure.security.AccesoMaquinaria;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Adaptador de Entrada REST para el módulo de Maquinaria.
 * Protegido mediante JWT y control de acceso por rol (RBAC).
 */
@RestController
@RequestMapping("/api/v1/maquinas")
public class MaquinaController {

    private final RegistrarMaquinaUseCase registrarMaquinaUseCase;
    private final ConsultarMaquinaUseCase consultarMaquinaUseCase;
    private final ActualizarMaquinaUseCase actualizarMaquinaUseCase;
    private final CambiarEstadoMaquinaUseCase cambiarEstadoMaquinaUseCase;
    private final EliminarMaquinaUseCase eliminarMaquinaUseCase;
    private final MaquinaRestMapper mapper;
    private final AccesoMaquinaria accesoMaquinaria;

    public MaquinaController(
            RegistrarMaquinaUseCase registrarMaquinaUseCase,
            ConsultarMaquinaUseCase consultarMaquinaUseCase,
            ActualizarMaquinaUseCase actualizarMaquinaUseCase,
            CambiarEstadoMaquinaUseCase cambiarEstadoMaquinaUseCase,
            EliminarMaquinaUseCase eliminarMaquinaUseCase,
            MaquinaRestMapper mapper,
            AccesoMaquinaria accesoMaquinaria
    ) {
        this.registrarMaquinaUseCase = registrarMaquinaUseCase;
        this.consultarMaquinaUseCase = consultarMaquinaUseCase;
        this.actualizarMaquinaUseCase = actualizarMaquinaUseCase;
        this.cambiarEstadoMaquinaUseCase = cambiarEstadoMaquinaUseCase;
        this.eliminarMaquinaUseCase = eliminarMaquinaUseCase;
        this.mapper = mapper;
        this.accesoMaquinaria = accesoMaquinaria;
    }

    /**
     * Registra una nueva máquina para la empresa del ADMINISTRADOR autenticado.
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<MaquinaResponse>> registrar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody RegistrarMaquinaRequest request
    ) {
        Maquina maquina = registrarMaquinaUseCase.registrar(
                mapper.toRegistrarCommand(principal.empresaId(), request)
        );
        MaquinaResponse response = mapper.toResponse(maquina);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.created("Máquina registrada exitosamente", response));
    }

    /**
     * Lista todas las máquinas de la empresa del usuario autenticado.
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<List<MaquinaResponse>>> listarPorEmpresa(
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        List<MaquinaResponse> maquinas = consultarMaquinaUseCase.listarPorEmpresa(principal.empresaId())
                .stream()
                .map(mapper::toResponse)
                .toList();

        return ResponseEntity.ok(ApiResponse.ok("Máquinas consultadas exitosamente", maquinas));
    }

    /**
     * Consulta pública del Pasaporte Digital mediante código QR.
     */
    @GetMapping("/qr/{qrId}")
    public ResponseEntity<ApiResponse<MaquinaPasaporteResponse>> consultarPasaportePorQR(
            @PathVariable("qrId") UUID qrId
    ) {
        Maquina maquina = consultarMaquinaUseCase.buscarPorIdentificadorPublicoQR(qrId);
        return ResponseEntity.ok(ApiResponse.ok(
                "Pasaporte digital consultado exitosamente",
                mapper.toPasaporteResponse(maquina)
        ));
    }

    /**
     * Consulta una máquina por su ID interno dentro de la empresa del usuario.
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO', 'TECNICO')")
    public ResponseEntity<ApiResponse<MaquinaResponse>> buscarPorId(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable("id") UUID id
    ) {
        accesoMaquinaria.verificarConsulta(principal, id);
        Maquina maquina = consultarMaquinaUseCase.buscarPorId(id, principal.empresaId());
        return ResponseEntity.ok(ApiResponse.ok("Máquina encontrada", mapper.toResponse(maquina)));
    }

    /**
     * Actualiza los datos generales de una máquina (solo ADMINISTRADOR).
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<MaquinaResponse>> actualizar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable("id") UUID id,
            @Valid @RequestBody ActualizarMaquinaRequest request
    ) {
        Maquina maquina = actualizarMaquinaUseCase.actualizar(
                mapper.toActualizarCommand(id, principal.empresaId(), request)
        );
        return ResponseEntity.ok(ApiResponse.ok("Máquina actualizada exitosamente", mapper.toResponse(maquina)));
    }

    /**
     * Cambia el estado operativo (ADMINISTRADOR o TECNICO).
     */
    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<MaquinaResponse>> cambiarEstado(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable("id") UUID id,
            @Valid @RequestBody CambiarEstadoMaquinaRequest request
    ) {
        Maquina maquina = cambiarEstadoMaquinaUseCase.cambiarEstado(
                id,
                principal.empresaId(),
                request.estadoOperativo()
        );
        return ResponseEntity.ok(ApiResponse.ok("Estado operativo actualizado exitosamente", mapper.toResponse(maquina)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> eliminar(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable("id") UUID id
    ) {
        eliminarMaquinaUseCase.eliminar(id, principal.empresaId());
        return ResponseEntity.ok(ApiResponse.ok("Máquina eliminada exitosamente", null));
    }
}
