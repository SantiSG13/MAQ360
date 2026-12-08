package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.application.service.GestionReportesService;
import com.maq360.application.service.GestionReportesService.*;
import com.maq360.domain.model.PrioridadOrdenTrabajo;
import com.maq360.infrastructure.adapter.in.rest.dto.request.ReportarFallaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.out.persistence.ReporteOperarioEntity.Tipo;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class ReporteOperarioController {
    private final GestionReportesService reportes;

    public ReporteOperarioController(GestionReportesService reportes) {
        this.reportes = reportes;
    }

    @GetMapping("/reportes-operarios")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public ApiResponse<List<Reporte>> listar(@AuthenticationPrincipal UsuarioPrincipal p) {
        return ApiResponse.ok("Reportes consultados", reportes.listar(p));
    }

    @PostMapping("/reportes-operarios")
    @PreAuthorize("hasRole('OPERARIO')")
    public ResponseEntity<ApiResponse<Reporte>> crear(@AuthenticationPrincipal UsuarioPrincipal p, @Valid @RequestBody Nuevo datos) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Reporte enviado", reportes.crear(p, datos)));
    }

    @PostMapping("/ordenes/reportes")
    @PreAuthorize("hasRole('OPERARIO')")
    public ResponseEntity<ApiResponse<Reporte>> crearDesdeRutaAnterior(@AuthenticationPrincipal UsuarioPrincipal p,
            @Valid @RequestBody ReportarFallaRequest datos) {
        var urgencia = datos.prioridad() == null ? PrioridadOrdenTrabajo.ALTA : datos.prioridad();
        return crear(p, new Nuevo(Tipo.MAQUINARIA,
                datos.maquinaId(), datos.titulo(), datos.descripcion(), urgencia));
    }

    @PatchMapping("/reportes-operarios/{id}/informativo")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ApiResponse<Reporte> resolver(@AuthenticationPrincipal UsuarioPrincipal p, @PathVariable UUID id, @Valid @RequestBody Resolver datos) {
        return ApiResponse.ok("Reporte resuelto", reportes.resolver(p, id, datos));
    }

    @PostMapping("/reportes-operarios/{id}/mantenimiento")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ApiResponse<Reporte> convertir(@AuthenticationPrincipal UsuarioPrincipal p, @PathVariable UUID id, @Valid @RequestBody Convertir datos) {
        return ApiResponse.ok("Mantenimiento generado", reportes.convertir(p, id, datos));
    }
}
