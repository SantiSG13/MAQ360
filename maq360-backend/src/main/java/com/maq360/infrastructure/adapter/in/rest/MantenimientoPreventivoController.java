package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.port.in.GestionarMantenimientosPreventivosUseCase;
import com.maq360.domain.port.in.GestionarMantenimientosPreventivosUseCase.PlanCommand;
import com.maq360.infrastructure.adapter.in.rest.dto.request.*;
import com.maq360.infrastructure.adapter.in.rest.dto.response.*;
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
@RequestMapping("/api/v1/preventivos")
public class MantenimientoPreventivoController {
    private final GestionarMantenimientosPreventivosUseCase useCase;
    public MantenimientoPreventivoController(GestionarMantenimientosPreventivosUseCase useCase){this.useCase=useCase;}

    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<List<MantenimientoPreventivoResponse>>> listar(@AuthenticationPrincipal UsuarioPrincipal p) {
        var data=useCase.listar(p.empresaId()).stream().map(MantenimientoPreventivoResponse::fromDomain).toList();
        return ResponseEntity.ok(ApiResponse.ok("Planes preventivos consultados",data));
    }

    @GetMapping("/mis-mantenimientos")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<MantenimientoPreventivoResponse>>> listarMios(@AuthenticationPrincipal UsuarioPrincipal p) {
        var data = useCase.listar(p.empresaId()).stream().filter(plan -> p.rol().name().equals("TECNICO")
                        && p.id().equals(plan.getTecnicoId()) && plan.isActivo())
                .map(MantenimientoPreventivoResponse::fromDomain).toList();
        return ResponseEntity.ok(ApiResponse.ok("Mantenimientos asignados consultados", data));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<MantenimientoPreventivoResponse>> crear(@AuthenticationPrincipal UsuarioPrincipal p,
            @Valid @RequestBody MantenimientoPreventivoRequest r) {
        var result=useCase.crear(command(p,r));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Plan preventivo creado",MantenimientoPreventivoResponse.fromDomain(result)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<MantenimientoPreventivoResponse>> actualizar(@AuthenticationPrincipal UsuarioPrincipal p,
            @PathVariable UUID id,@Valid @RequestBody MantenimientoPreventivoRequest r) {
        return ResponseEntity.ok(ApiResponse.ok("Plan preventivo actualizado",MantenimientoPreventivoResponse.fromDomain(useCase.actualizar(p.empresaId(),id,command(p,r)))));
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<ApiResponse<MantenimientoPreventivoResponse>> cambiarEstado(@AuthenticationPrincipal UsuarioPrincipal p,
            @PathVariable UUID id,@Valid @RequestBody EstadoPreventivoRequest r) {
        return ResponseEntity.ok(ApiResponse.ok("Estado del plan actualizado",MantenimientoPreventivoResponse.fromDomain(useCase.cambiarActivo(p.empresaId(),id,r.activo()))));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> eliminar(@AuthenticationPrincipal UsuarioPrincipal p, @PathVariable UUID id) {
        useCase.eliminar(p.empresaId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Plan preventivo eliminado", null));
    }

    @PostMapping("/{id}/orden")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<OrdenTrabajoResponse>> generarOrden(@AuthenticationPrincipal UsuarioPrincipal p,@PathVariable UUID id) {
        var orden=useCase.generarOrden(p.empresaId(),id,p.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Orden preventiva asignada al técnico",OrdenTrabajoResponse.fromDomain(orden)));
    }

    private PlanCommand command(UsuarioPrincipal p,MantenimientoPreventivoRequest r) {
        return new PlanCommand(p.empresaId(),p.id(),r.maquinaId(),r.tecnicoId(),r.nombre(),r.instrucciones(),r.intervaloDias(),r.proximaFecha());
    }
}
