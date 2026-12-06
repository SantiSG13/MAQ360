package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.model.EstadoOrdenTrabajo;
import com.maq360.domain.model.OrdenTrabajo;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase.CrearOrdenCommand;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase.ReportarFallaCommand;
import com.maq360.infrastructure.adapter.in.rest.dto.request.*;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.OrdenTrabajoResponse;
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

@RestController
@RequestMapping("/api/v1/ordenes")
public class OrdenTrabajoController {
    private final GestionarOrdenesTrabajoUseCase useCase;
    private final AccesoMaquinaria accesoMaquinaria;

    public OrdenTrabajoController(GestionarOrdenesTrabajoUseCase useCase, AccesoMaquinaria accesoMaquinaria) {
        this.useCase = useCase;
        this.accesoMaquinaria = accesoMaquinaria;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO', 'TECNICO')")
    public ResponseEntity<ApiResponse<List<OrdenTrabajoResponse>>> listar(@AuthenticationPrincipal UsuarioPrincipal p) {
        var data = useCase.listar(p.empresaId(), p.id(), p.rol()).stream().map(OrdenTrabajoResponse::fromDomain).toList();
        return ResponseEntity.ok(ApiResponse.ok("Órdenes consultadas", data));
    }

    @Transactional
    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> crear(@AuthenticationPrincipal UsuarioPrincipal p,
                                                                     @Valid @RequestBody CrearOrdenTrabajoRequest r) {
        var orden = useCase.crear(new CrearOrdenCommand(p.empresaId(), p.id(), r.maquinaId(), r.empleadoId(),
                r.tipo(), r.titulo(), r.descripcion(), r.prioridad(), r.fechaInicio(), r.fechaLimite()));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Orden asignada", OrdenTrabajoResponse.fromDomain(orden)));
    }

    @PostMapping("/reportes")
    @PreAuthorize("hasRole('OPERARIO')")
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> reportar(@AuthenticationPrincipal UsuarioPrincipal p,
                                                                       @Valid @RequestBody ReportarFallaRequest r) {
        accesoMaquinaria.verificarReporte(p, r.maquinaId());
        var orden = useCase.reportarFalla(new ReportarFallaCommand(p.empresaId(), p.id(), r.maquinaId(),
                r.titulo(), r.descripcion(), r.prioridad()));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Falla reportada al jefe", OrdenTrabajoResponse.fromDomain(orden)));
    }

    @PatchMapping("/{id}/asignacion")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> asignar(@AuthenticationPrincipal UsuarioPrincipal p,
                                                                      @PathVariable UUID id,
                                                                      @Valid @RequestBody AsignarOrdenRequest r) {
        return ok("Orden asignada", useCase.asignar(p.empresaId(), id, r.empleadoId()));
    }

    @Transactional
    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('OPERARIO', 'TECNICO')")
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> cambiarEstado(@AuthenticationPrincipal UsuarioPrincipal p,
                                                                            @PathVariable UUID id,
                                                                            @Valid @RequestBody ActualizarOrdenRequest r) {
        if (r.estado() != EstadoOrdenTrabajo.EN_PROGRESO && r.estado() != EstadoOrdenTrabajo.BLOQUEADA
                && r.estado() != EstadoOrdenTrabajo.EN_REVISION)
            throw new IllegalArgumentException("El empleado puede iniciar, bloquear o enviar a revisión una orden.");
        return ok("Avance de la orden actualizado", useCase.cambiarEstado(p.empresaId(), id, p.id(), r.estado(), r.informe(), r.materialesUsados()));
    }

    @PatchMapping("/{id}/revision")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> revisar(@AuthenticationPrincipal UsuarioPrincipal p,
                                                                       @PathVariable UUID id,
                                                                       @Valid @RequestBody RevisionOrdenRequest r) {
        return ok(r.aprobado() ? "Trabajo aprobado" : "Trabajo devuelto para correcciones",
                useCase.resolverRevision(p.empresaId(), id, r.aprobado(), r.comentario()));
    }

    @PatchMapping("/{id}/cancelar")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> cancelar(@AuthenticationPrincipal UsuarioPrincipal p, @PathVariable UUID id) {
        return ok("Orden cancelada", useCase.cancelar(p.empresaId(), id));
    }

    private ResponseEntity<ApiResponse<OrdenTrabajoResponse>> ok(String message, OrdenTrabajo orden) {
        return ResponseEntity.ok(ApiResponse.ok(message, OrdenTrabajoResponse.fromDomain(orden)));
    }
}
