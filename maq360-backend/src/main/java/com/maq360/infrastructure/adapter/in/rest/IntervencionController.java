package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.application.service.CicloMantenimientoService;
import com.maq360.application.service.CicloMantenimientoService.*;
import com.maq360.infrastructure.adapter.in.rest.dto.response.*;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ordenes/{id}/intervencion")
public class IntervencionController {
    private final CicloMantenimientoService servicio;
    public IntervencionController(CicloMantenimientoService servicio) { this.servicio=servicio; }
    public record Solicitud(@NotNull Accion accion, @NotNull @PositiveOrZero Long version,
            @Size(max=4000) String informe, @Size(max=4000) String materiales,
            @Size(max=20) String resultado, @Size(max=4000) String pendientes, @Size(max=4000) String comentario) {}
    public record ContinuacionSolicitud(@NotNull UUID tecnicoId,@NotNull java.time.LocalDate fechaInicio,
        @NotBlank @Size(max=150) String titulo,@NotBlank @Size(max=4000) String instrucciones) {}
    @PostMapping("/continuaciones")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ApiResponse<OrdenTrabajoResponse> continuar(@AuthenticationPrincipal UsuarioPrincipal p,@PathVariable UUID id,@Valid @RequestBody ContinuacionSolicitud r){
        return ApiResponse.ok("Continuación programada",OrdenTrabajoResponse.fromDomain(servicio.continuar(p.empresaId(),id,p.id(),p.rol(),new Continuacion(r.tecnicoId(),r.fechaInicio(),r.titulo(),r.instrucciones()))));
    }
    @PatchMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','TECNICO')")
    public ApiResponse<OrdenTrabajoResponse> cambiar(@AuthenticationPrincipal UsuarioPrincipal p,
            @PathVariable UUID id, @Valid @RequestBody Solicitud r) {
        var orden=servicio.ejecutar(p.empresaId(),id,p.id(),p.rol(),new Cambio(r.accion(),r.version(),r.informe(),r.materiales(),r.resultado(),r.pendientes(),r.comentario()));
        return ApiResponse.ok("Mantenimiento actualizado",OrdenTrabajoResponse.fromDomain(orden));
    }
}
