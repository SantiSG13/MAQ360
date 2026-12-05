package com.maq360.infrastructure.adapter.in.rest;

import org.springframework.transaction.annotation.Transactional;

import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.in.GestionarUsuariosUseCase;
import com.maq360.domain.port.in.GestionarUsuariosUseCase.CrearEmpleadoCommand;
import com.maq360.infrastructure.adapter.in.rest.dto.request.CambiarEstadoActivoRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.CrearEmpleadoRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.UsuarioResponse;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Gestión de empleados (OPERARIO y TECNICO) exclusiva del ADMINISTRADOR de la empresa.
 */
@RestController
@RequestMapping("/api/v1/usuarios")
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class UsuarioController {

    private final GestionarUsuariosUseCase gestionarUsuariosUseCase;

    public UsuarioController(GestionarUsuariosUseCase gestionarUsuariosUseCase) {
        this.gestionarUsuariosUseCase = gestionarUsuariosUseCase;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UsuarioResponse>>> listarEquipo(
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        List<UsuarioResponse> usuarios = gestionarUsuariosUseCase.listarPorEmpresa(principal.empresaId())
                .stream()
                .map(UsuarioResponse::fromDomain)
                .toList();

        return ResponseEntity.ok(ApiResponse.ok("Equipo consultado exitosamente", usuarios));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UsuarioResponse>> crearEmpleado(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @Valid @RequestBody CrearEmpleadoRequest request
    ) {
        Usuario empleado = gestionarUsuariosUseCase.crearEmpleado(new CrearEmpleadoCommand(
                principal.empresaId(),
                request.nombreCompleto(),
                request.email(),
                request.password(),
                request.rol()
        ));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.created("Empleado registrado exitosamente", UsuarioResponse.fromDomain(empleado)));
    }

    @Transactional
    @PatchMapping("/{id}/estado")
    public ResponseEntity<ApiResponse<UsuarioResponse>> cambiarEstado(
            @AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable("id") UUID id,
            @Valid @RequestBody CambiarEstadoActivoRequest request
    ) {
        Usuario actualizado = gestionarUsuariosUseCase.cambiarEstado(
                id,
                principal.empresaId(),
                principal.id(),
                request.activo()
        );

        return ResponseEntity.ok(ApiResponse.ok(
                "Estado del usuario actualizado exitosamente",
                UsuarioResponse.fromDomain(actualizado)
        ));
    }
}
