package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.port.in.GestionarUsuariosPlataformaUseCase;
import com.maq360.infrastructure.adapter.in.rest.dto.request.CambiarEstadoActivoRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.UsuarioResponse;
import com.maq360.infrastructure.security.AuditoriaPlataforma;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/usuarios")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminUsuarioController {
    private final GestionarUsuariosPlataformaUseCase usuarios;
    private final AuditoriaPlataforma auditoria;

    public AdminUsuarioController(GestionarUsuariosPlataformaUseCase usuarios, AuditoriaPlataforma auditoria) {
        this.usuarios = usuarios;
        this.auditoria = auditoria;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UsuarioResponse>>> listar() {
        var resultado = usuarios.listarTodos().stream().map(UsuarioResponse::fromDomain).toList();
        return ResponseEntity.ok(ApiResponse.ok("Usuarios consultados exitosamente", resultado));
    }

    @PatchMapping("/{id}/estado")
    @Transactional
    public ResponseEntity<ApiResponse<UsuarioResponse>> cambiarEstado(
            @PathVariable UUID id,
            @Valid @RequestBody CambiarEstadoActivoRequest request,
            @AuthenticationPrincipal UsuarioPrincipal actor
    ) {
        var guardado = usuarios.cambiarEstado(id, request.activo(), actor.id());
        auditoria.registrar(actor.id(), request.activo() ? "ACTIVAR_CUENTA" : "SUSPENDER_CUENTA", "USUARIO", id);
        return ResponseEntity.ok(ApiResponse.ok("Estado de la cuenta actualizado", UsuarioResponse.fromDomain(guardado)));
    }
}
