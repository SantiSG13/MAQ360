package com.maq360.infrastructure.security;

import com.maq360.domain.exception.AccesoDenegadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.model.RolUsuario;
import com.maq360.infrastructure.adapter.out.persistence.SpringDataOrdenTrabajoRepository;
import com.maq360.infrastructure.adapter.out.persistence.SpringDataProgramacionOperadorRepository;
import com.maq360.infrastructure.adapter.out.persistence.SpringDataReporteOperarioRepository;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class AccesoMaquinaria {
    private final SpringDataOrdenTrabajoRepository ordenes;
    private final SpringDataProgramacionOperadorRepository programaciones;

    private final SpringDataReporteOperarioRepository reportes;

    public AccesoMaquinaria(SpringDataOrdenTrabajoRepository ordenes,
                            SpringDataProgramacionOperadorRepository programaciones, SpringDataReporteOperarioRepository reportes) {
        this.ordenes = ordenes;
        this.programaciones = programaciones;
        this.reportes = reportes;
    }

    public void verificarConsulta(UsuarioPrincipal principal, UUID maquinaId) {
        if (principal.rol() == RolUsuario.ADMINISTRADOR) return;
        if (principal.rol() == RolUsuario.OPERARIO && tieneAsignacion(principal, maquinaId)) return;
        if ((principal.rol() == RolUsuario.OPERARIO || principal.rol() == RolUsuario.TECNICO)
                && ordenes.existsByEmpresaIdAndMaquinaIdAndAsignadoAId(principal.empresaId(), maquinaId, principal.id())) return;
        if ((principal.rol() == RolUsuario.OPERARIO || principal.rol() == RolUsuario.TECNICO)
                && ordenes.existsByEmpresaIdAndMaquinaIdAndCreadoPorId(principal.empresaId(), maquinaId, principal.id())) return;
        if (principal.rol() == RolUsuario.OPERARIO
                && reportes.existsByEmpresaIdAndAutorIdAndMaquinaId(principal.empresaId(), principal.id(), maquinaId)) return;
        throw new MaquinaNoEncontradaException(maquinaId);
    }

    public void verificarReporte(UsuarioPrincipal principal, UUID maquinaId) {
        if (principal.rol() != RolUsuario.OPERARIO || !tieneAsignacion(principal, maquinaId)) {
            throw new AccesoDenegadoException("Solo puedes reportar fallas de tu máquina asignada.");
        }
    }

    private boolean tieneAsignacion(UsuarioPrincipal principal, UUID maquinaId) {
        return maquinaId != null && programaciones.findByEmpresaIdAndOperadorId(principal.empresaId(), principal.id())
                .map(programacion -> maquinaId.equals(programacion.getMaquinaId()))
                .orElse(false);
    }
}
