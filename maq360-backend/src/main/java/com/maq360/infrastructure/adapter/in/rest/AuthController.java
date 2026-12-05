package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.port.in.AuthUseCase;
import com.maq360.domain.port.in.AuthUseCase.LoginCommand;
import com.maq360.domain.port.in.AuthUseCase.RegistrarEmpresaCommand;
import com.maq360.domain.port.in.AuthUseCase.RegistroEmpleadoCommand;
import com.maq360.infrastructure.adapter.in.rest.dto.request.RegistroEmpleadoRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.LoginRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.RegistrarEmpresaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.AuthResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.EmpresaResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.UsuarioResponse;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthUseCase authUseCase;

    public AuthController(AuthUseCase authUseCase) {
        this.authUseCase = authUseCase;
    }

    /**
     * Registra una nueva empresa junto con su usuario ADMINISTRADOR.
     */
    @PostMapping("/registro-empresa")
    @Transactional
    public ResponseEntity<ApiResponse<AuthResponse>> registrarEmpresa(
            @Valid @RequestBody RegistrarEmpresaRequest request
    ) {
        var result = authUseCase.registrarEmpresaYAdministrador(new RegistrarEmpresaCommand(
                request.nombreEmpresa(),
                request.nit(),
                request.telefono(),
                request.direccion(),
                request.nombreAdministrador(),
                request.email(),
                request.password()
        ));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.created("Empresa y administrador registrados exitosamente", AuthResponse.fromResult(result)));
    }

    /** Registra una solicitud de acceso de operario o técnico que debe aprobar su jefe. */
    @PostMapping("/registro-empleado")
    @Transactional
    public ResponseEntity<ApiResponse<UsuarioResponse>> registrarEmpleado(
            @Valid @RequestBody RegistroEmpleadoRequest request
    ) {
        var usuario = authUseCase.solicitarAccesoEmpleado(new RegistroEmpleadoCommand(
                request.nitEmpresa(),
                request.nombreCompleto(),
                request.email(),
                request.password(),
                request.rol()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(
                "Solicitud enviada. El jefe de tu empresa debe activar tu cuenta.",
                UsuarioResponse.fromDomain(usuario)
        ));
    }

    /**
     * Inicia sesión con correo y contraseña, devolviendo un JWT.
     */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request
    ) {
        var result = authUseCase.iniciarSesion(new LoginCommand(
                request.email(),
                request.password()
        ));

        return ResponseEntity.ok(ApiResponse.ok("Inicio de sesión exitoso", AuthResponse.fromResult(result)));
    }

    /**
     * Devuelve el perfil del usuario autenticado actualmente.
     */
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthResponse>> me(
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        var perfil = authUseCase.obtenerUsuarioActual(principal.id());
        var response = new AuthResponse(
                null,
                UsuarioResponse.fromDomain(perfil.usuario()),
                EmpresaResponse.fromDomain(perfil.empresa())
        );
        return ResponseEntity.ok(ApiResponse.ok("Perfil consultado exitosamente", response));
    }
}
