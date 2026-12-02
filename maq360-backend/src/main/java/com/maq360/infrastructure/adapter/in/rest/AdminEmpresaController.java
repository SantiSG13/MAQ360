package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.model.Empresa;
import com.maq360.domain.port.in.GestionarEmpresasAdminUseCase;
import com.maq360.infrastructure.adapter.in.rest.dto.request.CambiarEstadoActivoRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.EmpresaResponse;
import com.maq360.infrastructure.security.AuditoriaPlataforma;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Administración global de empresas exclusiva del SUPER_ADMIN.
 */
@RestController
@RequestMapping("/api/v1/admin/empresas")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminEmpresaController {

    private final GestionarEmpresasAdminUseCase gestionarEmpresasAdminUseCase;
    private final AuditoriaPlataforma auditoria;

    public AdminEmpresaController(GestionarEmpresasAdminUseCase gestionarEmpresasAdminUseCase, AuditoriaPlataforma auditoria) {
        this.gestionarEmpresasAdminUseCase = gestionarEmpresasAdminUseCase;
        this.auditoria = auditoria;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<EmpresaResponse>>> listarEmpresas() {
        List<EmpresaResponse> empresas = gestionarEmpresasAdminUseCase.listarTodas()
                .stream()
                .map(EmpresaResponse::fromDomain)
                .toList();

        return ResponseEntity.ok(ApiResponse.ok("Empresas consultadas exitosamente", empresas));
    }

    @PatchMapping("/{id}/estado")
    @Transactional
    public ResponseEntity<ApiResponse<EmpresaResponse>> cambiarEstado(
            @PathVariable("id") UUID id,
            @Valid @RequestBody CambiarEstadoActivoRequest request,
            @AuthenticationPrincipal UsuarioPrincipal actor
    ) {
        Empresa actualizada = gestionarEmpresasAdminUseCase.cambiarEstado(id, request.activo());
        auditoria.registrar(actor.id(), request.activo() ? "ACTIVAR_EMPRESA" : "SUSPENDER_EMPRESA", "EMPRESA", id);
        return ResponseEntity.ok(ApiResponse.ok(
                "Estado de la empresa actualizado exitosamente",
                EmpresaResponse.fromDomain(actualizada)
        ));
    }
}
