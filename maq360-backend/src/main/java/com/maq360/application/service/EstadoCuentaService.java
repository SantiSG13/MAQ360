package com.maq360.application.service;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.out.OrdenTrabajoRepositoryPort;
import com.maq360.domain.port.out.ValidarReactivacionOperarioPort;

public class EstadoCuentaService {
    private final OrdenTrabajoRepositoryPort ordenes;
    private final ValidarReactivacionOperarioPort reactivacion;

    public EstadoCuentaService(OrdenTrabajoRepositoryPort ordenes, ValidarReactivacionOperarioPort reactivacion) {
        this.ordenes = ordenes;
        this.reactivacion = reactivacion;
    }

    public void aplicar(Usuario usuario, boolean activo) {
        if (usuario.isActivo() == activo) return;
        if (!activo && usuario.getRol() == RolUsuario.TECNICO
                && ordenes.listarPorAsignado(usuario.getEmpresaId(), usuario.getId()).stream()
                .anyMatch(orden -> switch (orden.getEstado()) {
                    case PENDIENTE, EN_PROGRESO, BLOQUEADA -> true;
                    default -> false;
                })) {
            throw new IllegalArgumentException(
                    "El técnico tiene órdenes pendientes, en progreso o bloqueadas. Resuelve su asignación o atención antes de desactivarlo.");
        }
        if (activo && usuario.getRol() == RolUsuario.OPERARIO) {
            reactivacion.validar(usuario.getEmpresaId(), usuario.getId());
        }
        if (activo) usuario.activar(); else usuario.desactivar();
    }
}
