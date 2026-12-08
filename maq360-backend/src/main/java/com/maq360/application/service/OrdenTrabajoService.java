package com.maq360.application.service;

import com.maq360.domain.exception.AccesoDenegadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.exception.OrdenTrabajoNoEncontradaException;
import com.maq360.domain.exception.UsuarioNoEncontradoException;
import com.maq360.domain.model.*;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.out.MaquinaRepositoryPort;
import com.maq360.domain.port.out.MantenimientoPreventivoRepositoryPort;
import com.maq360.domain.port.out.OrdenTrabajoRepositoryPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/** Reglas de asignación, transiciones y separación de datos por empresa. */
public class OrdenTrabajoService implements GestionarOrdenesTrabajoUseCase {
    private final OrdenTrabajoRepositoryPort ordenes;
    private final UsuarioRepositoryPort usuarios;
    private final MaquinaRepositoryPort maquinas;
    private final MantenimientoPreventivoRepositoryPort planesPreventivos;

    public OrdenTrabajoService(OrdenTrabajoRepositoryPort ordenes, UsuarioRepositoryPort usuarios, MaquinaRepositoryPort maquinas,
                               MantenimientoPreventivoRepositoryPort planesPreventivos) {
        this.ordenes = Objects.requireNonNull(ordenes);
        this.usuarios = Objects.requireNonNull(usuarios);
        this.maquinas = Objects.requireNonNull(maquinas);
        this.planesPreventivos = Objects.requireNonNull(planesPreventivos);
    }

    @Override public List<OrdenTrabajo> listar(UUID empresaId, UUID usuarioId, RolUsuario rol) {
        return rol == RolUsuario.ADMINISTRADOR
                ? ordenes.listarPorEmpresa(empresaId)
                : ordenes.listarParaUsuario(empresaId, usuarioId);
    }

    @Override public OrdenTrabajo crear(CrearOrdenCommand c) {
        if (c.tipo() == TipoOrdenTrabajo.REPORTE_FALLA) {
            throw new AccesoDenegadoException("Los reportes de fallas se crean desde el perfil de operario.");
        }
        boolean mantenimiento = c.tipo() == TipoOrdenTrabajo.MANTENIMIENTO;
        if (mantenimiento && c.maquinaId() == null) throw new IllegalArgumentException("Selecciona la máquina afectada.");
        if (!mantenimiento) validarMaquina(c.maquinaId(), c.empresaId());
        validarEmpleado(c.empleadoId(), c.empresaId(), c.tipo());
        if (mantenimiento) {
            maquinas.buscarParaActualizar(c.maquinaId(), c.empresaId())
                    .orElseThrow(() -> new MaquinaNoEncontradaException(c.maquinaId()));
            if (ordenes.tieneIntervencionActiva(c.empresaId(), c.maquinaId())) {
                throw new IllegalArgumentException("La máquina ya tiene una intervención pendiente o en curso.");
            }
        }
        var prioridad = c.prioridad() == null ? PrioridadOrdenTrabajo.MEDIA : c.prioridad();
        LocalDate fechaLimite = c.tipo() == TipoOrdenTrabajo.MANTENIMIENTO
                ? fechaEnCincoDiasHabiles(c.fechaInicio())
                : c.fechaLimite();
        return ordenes.guardar(OrdenTrabajo.crear(c.empresaId(), c.maquinaId(), c.empleadoId(), c.creadorId(),
                c.tipo(), c.titulo(), c.descripcion(), prioridad, c.tipo() == TipoOrdenTrabajo.MANTENIMIENTO ? c.fechaInicio() : null, fechaLimite));
    }

    private LocalDate fechaEnCincoDiasHabiles(LocalDate fechaInicio) {
        if (fechaInicio == null) throw new IllegalArgumentException("Selecciona la fecha de inicio del mantenimiento.");
        LocalDate fecha = fechaInicio;
        int diasHabiles = 0;
        while (diasHabiles < 5) {
            fecha = fecha.plusDays(1);
            if (fecha.getDayOfWeek() != DayOfWeek.SATURDAY && fecha.getDayOfWeek() != DayOfWeek.SUNDAY) {
                diasHabiles++;
            }
        }
        return fecha;
    }

    @Override public OrdenTrabajo asignar(UUID empresaId, UUID ordenId, UUID empleadoId) {
        var orden = buscar(ordenId, empresaId);
        validarEmpleado(empleadoId, empresaId, orden.getTipo());
        orden.asignar(empleadoId);
        var guardada=ordenes.guardar(orden);
        planesPreventivos.buscarPorOrdenActivaId(ordenId).ifPresent(plan -> {
            plan.cambiarTecnico(empleadoId);
            planesPreventivos.guardar(plan);
        });
        return guardada;
    }

    @Override public OrdenTrabajo cambiarEstado(UUID empresaId, UUID ordenId, UUID actorId, EstadoOrdenTrabajo estado, String informe, String materialesUsados) {
        var orden = buscar(ordenId, empresaId);
        if (!actorId.equals(orden.getAsignadoAId())) throw new AccesoDenegadoException("Solo la persona asignada puede actualizar esta orden.");
        validarEmpleado(actorId, empresaId, orden.getTipo());
        if (estado == EstadoOrdenTrabajo.EN_PROGRESO && orden.getFechaInicio() != null
                && LocalDate.now(ZoneId.of("America/Bogota")).isBefore(orden.getFechaInicio())) {
            throw new IllegalArgumentException("El mantenimiento no se puede iniciar antes de la fecha programada.");
        }
        orden.cambiarEstado(estado, informe, materialesUsados);
        return ordenes.guardar(orden);
    }

    @Override public OrdenTrabajo cancelar(UUID empresaId, UUID ordenId) {
        var orden = buscar(ordenId, empresaId);
        orden.cancelar();
        var guardada=ordenes.guardar(orden);
        planesPreventivos.buscarPorOrdenActivaId(ordenId).ifPresent(plan -> {
            plan.liberarOrden(ordenId);
            planesPreventivos.guardar(plan);
        });
        return guardada;
    }

    @Override public OrdenTrabajo resolverRevision(UUID empresaId, UUID ordenId, boolean aprobado, String comentario) {
        var orden = buscar(ordenId, empresaId);
        if (!aprobado && orden.getEstado() == EstadoOrdenTrabajo.EN_REVISION) {
            var responsable = orden.getAsignadoAId() == null ? null
                    : usuarios.buscarParaActualizar(orden.getAsignadoAId()).orElse(null);
            if (responsable == null || !responsable.isActivo() || !empresaId.equals(responsable.getEmpresaId())) {
                throw new IllegalArgumentException(
                        "No se puede devolver la orden: reactiva primero a la persona responsable.");
            }
        }
        orden.resolverRevision(aprobado, comentario);
        var guardada=ordenes.guardar(orden);
        if (aprobado) {
            planesPreventivos.buscarPorOrdenActivaId(ordenId).ifPresent(plan -> {
                plan.registrarMantenimientoCompletado(ordenId,guardada.getCompletedAt());
                planesPreventivos.guardar(plan);
            });
        }
        return guardada;
    }

    private OrdenTrabajo buscar(UUID id, UUID empresaId) {
        return ordenes.buscarParaActualizar(id, empresaId)
                .orElseThrow(() -> new OrdenTrabajoNoEncontradaException(id));
    }

    private void validarMaquina(UUID maquinaId, UUID empresaId) {
        if (maquinaId == null) return;
        maquinas.buscarPorId(maquinaId).filter(m -> m.getEmpresaId().equals(empresaId))
                .orElseThrow(() -> new MaquinaNoEncontradaException(maquinaId));
    }

    private void validarEmpleado(UUID empleadoId, UUID empresaId, TipoOrdenTrabajo tipo) {
        if (empleadoId == null) throw new IllegalArgumentException("Asigna la orden a un empleado.");
        var usuario = usuarios.buscarParaActualizar(empleadoId).orElseThrow(() -> new UsuarioNoEncontradoException(empleadoId));
        if (!empresaId.equals(usuario.getEmpresaId()) || !usuario.isActivo()
                || (usuario.getRol() != RolUsuario.OPERARIO && usuario.getRol() != RolUsuario.TECNICO)) {
            throw new AccesoDenegadoException("Solo puedes asignar órdenes a empleados activos de tu empresa.");
        }
        if ((tipo == TipoOrdenTrabajo.MANTENIMIENTO || tipo == TipoOrdenTrabajo.REPORTE_FALLA)
                && usuario.getRol() != RolUsuario.TECNICO) {
            throw new IllegalArgumentException("Las órdenes de mantenimiento y fallas deben asignarse a un técnico.");
        }
        if (tipo == TipoOrdenTrabajo.OPERACION && usuario.getRol() != RolUsuario.OPERARIO) {
            throw new IllegalArgumentException("Las órdenes de operación deben asignarse a un operario.");
        }
    }
}
