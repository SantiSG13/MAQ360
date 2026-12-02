package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.port.in.ConsultarEstadisticasPlataformaUseCase;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.security.AuditoriaPlataforma;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminPlataformaController {
    private final ConsultarEstadisticasPlataformaUseCase estadisticas;
    private final AuditoriaPlataforma auditoria;

    public AdminPlataformaController(ConsultarEstadisticasPlataformaUseCase estadisticas, AuditoriaPlataforma auditoria) {
        this.estadisticas = estadisticas;
        this.auditoria = auditoria;
    }

    @GetMapping("/estadisticas")
    public ResponseEntity<ApiResponse<Map<String, Long>>> estadisticas() {
        var resultado = estadisticas.consultar();
        var data = Map.of("empresas", resultado.empresas(), "usuarios", resultado.usuarios());
        return ResponseEntity.ok(ApiResponse.ok("Estadísticas globales consultadas", data));
    }

    @GetMapping("/auditoria")
    public ResponseEntity<ApiResponse<?>> auditoria() {
        return ResponseEntity.ok(ApiResponse.ok("Registros de auditoría consultados", auditoria.ultimosRegistros()));
    }
}
