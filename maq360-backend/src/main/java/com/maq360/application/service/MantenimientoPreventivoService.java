package com.maq360.application.service;

import com.maq360.domain.exception.AccesoDenegadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.exception.UsuarioNoEncontradoException;
import com.maq360.domain.model.*;
import com.maq360.domain.port.in.GestionarMantenimientosPreventivosUseCase;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase.CrearOrdenCommand;
import com.maq360.domain.port.out.*;
import java.util.List;
import java.util.UUID;

public class MantenimientoPreventivoService implements GestionarMantenimientosPreventivosUseCase {
    private final MantenimientoPreventivoRepositoryPort planes;
    private final MaquinaRepositoryPort maquinas;
    private final UsuarioRepositoryPort usuarios;
    private final GestionarOrdenesTrabajoUseCase ordenes;

    public MantenimientoPreventivoService(MantenimientoPreventivoRepositoryPort planes, MaquinaRepositoryPort maquinas,
                                          UsuarioRepositoryPort usuarios, GestionarOrdenesTrabajoUseCase ordenes) {
        this.planes=planes; this.maquinas=maquinas; this.usuarios=usuarios; this.ordenes=ordenes;
    }

    @Override public List<MantenimientoPreventivo> listar(UUID empresaId) { return planes.listarPorEmpresa(empresaId); }

    @Override public MantenimientoPreventivo crear(PlanCommand c) {
        validarRecursos(c.empresaId(), c.maquinaId(), c.tecnicoId());
        return planes.guardar(MantenimientoPreventivo.crear(c.empresaId(), c.maquinaId(), c.tecnicoId(), c.creadorId(),
                c.nombre(), c.instrucciones(), c.intervaloDias(), c.proximaFecha()));
    }

    @Override public MantenimientoPreventivo actualizar(UUID empresaId, UUID id, PlanCommand c) {
        if (!empresaId.equals(c.empresaId())) throw new AccesoDenegadoException("El plan no pertenece a tu empresa.");
        var plan=buscar(empresaId,id); validarRecursos(empresaId,c.maquinaId(),c.tecnicoId());
        plan.actualizar(c.maquinaId(),c.tecnicoId(),c.nombre(),c.instrucciones(),c.intervaloDias(),c.proximaFecha());
        return planes.guardar(plan);
    }

    @Override public MantenimientoPreventivo cambiarActivo(UUID empresaId, UUID id, boolean activo) {
        var plan=buscar(empresaId,id); plan.cambiarActivo(activo); return planes.guardar(plan);
    }

    @Override public void eliminar(UUID empresaId, UUID id) {
        var plan = buscar(empresaId, id);
        if (plan.getOrdenActivaId() != null)
            throw new IllegalArgumentException("No se puede eliminar un plan con una orden preventiva activa. Cierra o cancela esa orden primero.");
        planes.eliminar(id);
    }

    @Override public OrdenTrabajo generarOrden(UUID empresaId, UUID planId, UUID creadorId) {
        var plan=buscar(empresaId,planId);
        var orden=ordenes.crear(new CrearOrdenCommand(empresaId,creadorId,plan.getMaquinaId(),plan.getTecnicoId(),
                TipoOrdenTrabajo.MANTENIMIENTO,"Preventivo · "+plan.getNombre(),plan.getInstrucciones(),
                PrioridadOrdenTrabajo.MEDIA,plan.getProximaFecha(),plan.getProximaFecha()));
        plan.asociarOrden(orden.getId()); planes.guardar(plan);
        return orden;
    }

    private MantenimientoPreventivo buscar(UUID empresaId, UUID id) {
        return planes.buscarPorId(id).filter(p -> p.getEmpresaId().equals(empresaId))
                .orElseThrow(() -> new IllegalArgumentException("No se encontró el plan preventivo de tu empresa."));
    }

    private void validarRecursos(UUID empresaId, UUID maquinaId, UUID tecnicoId) {
        maquinas.buscarPorId(maquinaId).filter(m -> empresaId.equals(m.getEmpresaId()))
                .orElseThrow(() -> new MaquinaNoEncontradaException(maquinaId));
        var tecnico=usuarios.buscarPorId(tecnicoId).orElseThrow(() -> new UsuarioNoEncontradoException(tecnicoId));
        if (!empresaId.equals(tecnico.getEmpresaId()) || !tecnico.isActivo() || tecnico.getRol()!=RolUsuario.TECNICO)
            throw new AccesoDenegadoException("El plan debe asignarse a un técnico activo de tu empresa.");
    }
}
