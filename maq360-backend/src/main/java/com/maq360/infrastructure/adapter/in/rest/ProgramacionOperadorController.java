package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.HorarioOperador;
import com.maq360.domain.exception.ConflictoProgramacionException;
import com.maq360.infrastructure.adapter.in.rest.dto.response.ApiResponse;
import com.maq360.infrastructure.adapter.out.persistence.*;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/programacion-operadores")
public class ProgramacionOperadorController {
    private final SpringDataProgramacionOperadorRepository programaciones;
    private final SpringDataUsuarioRepository usuarios;
    private final SpringDataMaquinaRepository maquinas;

    public ProgramacionOperadorController(SpringDataProgramacionOperadorRepository programaciones,
            SpringDataUsuarioRepository usuarios, SpringDataMaquinaRepository maquinas) {
        this.programaciones = programaciones; this.usuarios = usuarios; this.maquinas = maquinas;
    }

    public record ProgramacionRequest(UUID maquinaId, @NotBlank @Size(max=30) String turno,
            @NotBlank String horaInicio, @NotBlank String horaFin,
            @NotBlank @Size(max=100) String diasSemana, @Size(max=120) String area,
            @Size(max=1000) String observaciones) {}
    public record ProgramacionResponse(UUID operadorId, UUID maquinaId, String turno,
            String horaInicio, String horaFin, String diasSemana, String area,
            String observaciones, LocalDateTime updatedAt) {}

    @GetMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<ProgramacionResponse>>> listar(@AuthenticationPrincipal UsuarioPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Programación consultada", programaciones.findByEmpresaId(principal.empresaId())
                .stream().map(ProgramacionOperadorController::response).toList()));
    }

    @GetMapping("/mi-horario")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<ProgramacionResponse>> miHorario(@AuthenticationPrincipal UsuarioPrincipal principal) {
        ProgramacionResponse horario = programaciones.findByEmpresaIdAndOperadorId(principal.empresaId(), principal.id())
                .map(ProgramacionOperadorController::response).orElse(null);
        return ResponseEntity.ok(ApiResponse.ok("Horario personal consultado", horario));
    }

    @PutMapping("/{operadorId}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Transactional
    public ResponseEntity<ApiResponse<ProgramacionResponse>> guardar(@AuthenticationPrincipal UsuarioPrincipal principal,
            @PathVariable UUID operadorId, @Valid @RequestBody ProgramacionRequest request) {
        var operador = usuarios.findById(operadorId)
                .filter(u -> principal.empresaId().equals(u.getEmpresaId()) && u.getRol() == RolUsuario.OPERARIO)
                .orElseThrow(() -> new IllegalArgumentException("El operador no pertenece a esta empresa."));
        if (request.maquinaId() != null && maquinas.findByIdForUpdate(request.maquinaId(), principal.empresaId()).isEmpty())
            throw new IllegalArgumentException("La máquina no pertenece a esta empresa.");
        if (!request.horaInicio().matches("(?:[01]\\d|2[0-3]):[0-5]\\d") || !request.horaFin().matches("(?:[01]\\d|2[0-3]):[0-5]\\d"))
            throw new IllegalArgumentException("Indica las horas en formato HH:mm.");
        LocalTime inicio = LocalTime.parse(request.horaInicio());
        LocalTime fin = LocalTime.parse(request.horaFin());
        if (inicio.equals(fin)) throw new IllegalArgumentException("La hora de inicio y fin no pueden ser iguales.");
        HorarioOperador.parsearDias(request.diasSemana());
        if (request.maquinaId() != null) {
            boolean ocupada = programaciones.findByEmpresaIdAndMaquinaId(principal.empresaId(), request.maquinaId()).stream()
                    .filter(actual -> !actual.getOperadorId().equals(operadorId))
                    .anyMatch(actual -> HorarioOperador.seCruzan(request.diasSemana(), inicio, fin,
                            actual.getDiasSemana(), LocalTime.parse(actual.getHoraInicio()), LocalTime.parse(actual.getHoraFin())));
            if (ocupada) throw new ConflictoProgramacionException("Esa máquina ya está asignada a otro operador durante parte de ese turno y esos días.");
        }
        var existente = programaciones.findByEmpresaIdAndOperadorId(principal.empresaId(), operadorId);
        var entity = new ProgramacionOperadorEntity(existente.map(ProgramacionOperadorEntity::getId).orElse(UUID.randomUUID()),
                principal.empresaId(), operador.getId(), request.maquinaId(), request.turno().trim(),
                request.horaInicio(), request.horaFin(), request.diasSemana().trim(),
                request.area() == null ? "" : request.area().trim(),
                request.observaciones() == null ? "" : request.observaciones().trim(), LocalDateTime.now());
        return ResponseEntity.ok(ApiResponse.ok("Programación guardada", response(programaciones.save(entity))));
    }

    private static ProgramacionResponse response(ProgramacionOperadorEntity e) {
        return new ProgramacionResponse(e.getOperadorId(), e.getMaquinaId(), e.getTurno(), e.getHoraInicio(),
                e.getHoraFin(), e.getDiasSemana(), e.getArea(), e.getObservaciones(), e.getUpdatedAt());
    }
}
