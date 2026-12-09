package com.maq360.application.service;

import com.maq360.domain.model.*;
import com.maq360.domain.port.out.*;
import com.maq360.domain.exception.*;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CicloMantenimientoService {
    public enum Accion { INICIAR, GUARDAR, ENVIAR, APROBAR, DEVOLVER }
    public record Cambio(Accion accion, long version, String informe, String materiales,
                         String resultado, String pendientes, String comentario) {}
    private final OrdenTrabajoRepositoryPort ordenes;
    private final UsuarioRepositoryPort usuarios;
    private final MaquinaRepositoryPort maquinas;
    private final com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase revisiones;

    // La revisión existente conserva su sincronización con preventivos recurrentes.
    public CicloMantenimientoService(OrdenTrabajoRepositoryPort ordenes, UsuarioRepositoryPort usuarios,
            MaquinaRepositoryPort maquinas, com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase revisiones) {
        this.ordenes=ordenes; this.usuarios=usuarios; this.maquinas=maquinas;
        this.revisiones = revisiones;
    }

    public record Continuacion(UUID tecnicoId, LocalDate fechaInicio, String titulo, String instrucciones) {}
    @Transactional
    public OrdenTrabajo continuar(UUID empresa,UUID anteriorId,UUID actor,RolUsuario rol,Continuacion datos){
        var anterior=ordenes.buscarParaActualizar(anteriorId,empresa).orElseThrow(()->new OrdenTrabajoNoEncontradaException(anteriorId));
        var jefe=usuarios.buscarParaActualizar(actor).orElseThrow(()->new UsuarioNoEncontradoException(actor));
        if(rol!=RolUsuario.ADMINISTRADOR || jefe.getRol()!=RolUsuario.ADMINISTRADOR || !jefe.isActivo() || !empresa.equals(jefe.getEmpresaId())) throw new AccesoDenegadoException("Solo el jefe puede programar continuaciones.");
        if(!empresa.equals(anterior.getEmpresaId()) || !ContinuidadMantenimiento.incompletoAprobado(anterior)) throw new IllegalArgumentException("El mantenimiento debe estar aprobado e incompleto.");
        var tecnico=usuarios.buscarPorId(datos.tecnicoId()).orElseThrow(()->new UsuarioNoEncontradoException(datos.tecnicoId()));
        if(!tecnico.isActivo() || tecnico.getRol()!=RolUsuario.TECNICO || !empresa.equals(tecnico.getEmpresaId())) throw new AccesoDenegadoException("Selecciona un técnico activo de la empresa.");
        var maquina=maquinas.buscarParaActualizar(anterior.getMaquinaId(),empresa).orElseThrow(()->new MaquinaNoEncontradaException(anterior.getMaquinaId()));
        if(!empresa.equals(maquina.getEmpresaId())) throw new AccesoDenegadoException("Máquina de otra empresa.");
        var historial=ordenes.listarPorEmpresa(empresa);
        if(historial.stream().anyMatch(o->anteriorId.equals(o.getMantenimientoAnteriorId()) && o.getEstado()!=EstadoOrdenTrabajo.CANCELADA)) throw new IllegalArgumentException("Ya existe una continuación. Consulta esa intervención.");
        if(ordenes.tieneIntervencionActiva(empresa,anterior.getMaquinaId()) || maquinas.tieneProgramaciones(empresa,anterior.getMaquinaId())) throw new IllegalArgumentException("La máquina tiene una intervención o asignación incompatible.");
        var nueva=OrdenTrabajo.crear(empresa,anterior.getMaquinaId(),tecnico.getId(),actor,TipoOrdenTrabajo.MANTENIMIENTO,datos.titulo(),datos.instrucciones(),anterior.getPrioridad(),datos.fechaInicio(),OrdenTrabajoService.fechaEnCincoDiasHabiles(datos.fechaInicio()));
        nueva.restaurarMantenimientoAnterior(anteriorId);
        if(maquina.getEstadoOperativo()==EstadoOperativo.OPERATIVA) maquina.ponerEnEsperaMantenimiento();
        maquinas.guardar(maquina);
        return ordenes.guardar(nueva);
    }

    @Transactional
    public void reservarNueva(OrdenTrabajo orden) {
        var maquina=maquinas.buscarParaActualizar(orden.getMaquinaId(),orden.getEmpresaId()).orElseThrow(() -> new MaquinaNoEncontradaException(orden.getMaquinaId()));
        if(maquinas.tieneProgramaciones(orden.getEmpresaId(),orden.getMaquinaId()))
            throw new IllegalArgumentException("La máquina tiene operarios asignados. Libera o reasigna su máquina conservando sus horarios, o utiliza la conversión de un reporte con confirmación.");
        if(maquina.getEstadoOperativo()==EstadoOperativo.EN_MANTENIMIENTO || maquina.getEstadoOperativo()==EstadoOperativo.EN_ESPERA_MANTENIMIENTO)
            throw new IllegalArgumentException("La máquina ya está reservada para una intervención.");
        if(maquina.getEstadoOperativo()==EstadoOperativo.OPERATIVA) { maquina.ponerEnEsperaMantenimiento(); maquinas.guardar(maquina); }
    }

    @Transactional
    public OrdenTrabajo ejecutar(UUID empresa, UUID id, UUID actor, RolUsuario rol, Cambio c) {
        // Orden de bloqueo: orden -> persona -> máquina. No se bloquean otras órdenes al consultar conflictos.
        var orden=ordenes.buscarParaActualizar(id,empresa).orElseThrow(() -> new OrdenTrabajoNoEncontradaException(id));
        if (orden.getTipo()!=TipoOrdenTrabajo.MANTENIMIENTO) throw new IllegalArgumentException("Esta acción requiere una misión de mantenimiento.");
        var persona=usuarios.buscarParaActualizar(actor).orElseThrow(() -> new UsuarioNoEncontradoException(actor));
        boolean revision=c.accion()==Accion.APROBAR || c.accion()==Accion.DEVOLVER;
        var permitido=revision ? RolUsuario.ADMINISTRADOR : RolUsuario.TECNICO;
        if (rol!=permitido || persona.getRol()!=permitido || !persona.isActivo() || !empresa.equals(persona.getEmpresaId())
                || (!revision && !actor.equals(orden.getAsignadoAId())))
            throw new AccesoDenegadoException("No tienes permiso para modificar este mantenimiento.");
        var s=orden.getSeguimiento();
        if (s.version()!=c.version()) throw new IllegalArgumentException("El mantenimiento cambió en otra sesión. Actualiza antes de guardar; conserva tu borrador.");
        final var idMaquina=orden.getMaquinaId();
        var maquina=maquinas.buscarParaActualizar(idMaquina,empresa)
                .orElseThrow(() -> new MaquinaNoEncontradaException(idMaquina));
        final var maquinaId=orden.getMaquinaId();
        var ahora=LocalDateTime.now(ZoneId.of("America/Bogota"));
        switch(c.accion()) {
            case INICIAR -> {
                if (orden.getFechaInicio()!=null && ahora.toLocalDate().isBefore(orden.getFechaInicio()))
                    throw new IllegalArgumentException("El mantenimiento no puede iniciarse antes de la fecha programada.");
                if (orden.getEstado()!=EstadoOrdenTrabajo.PENDIENTE && orden.getEstado()!=EstadoOrdenTrabajo.BLOQUEADA)
                    throw new IllegalArgumentException("La intervención ya se inició o no puede iniciarse.");
                if (ordenes.listarPorEmpresa(empresa).stream().anyMatch(o -> !id.equals(o.getId())
                        && Objects.equals(o.getMaquinaId(),maquinaId)
                        && (o.getTipo()==TipoOrdenTrabajo.MANTENIMIENTO || o.getTipo()==TipoOrdenTrabajo.REPORTE_FALLA)
                        && o.getEstado()!=EstadoOrdenTrabajo.COMPLETADA && o.getEstado()!=EstadoOrdenTrabajo.CANCELADA))
                    throw new IllegalArgumentException("Existe otra intervención incompatible sobre esta máquina.");
                if (maquinas.tieneProgramaciones(empresa,maquinaId)) throw new IllegalArgumentException("La máquina aún tiene operarios asignados. El jefe debe liberar o reasignar la máquina conservando los horarios antes de iniciar.");
                orden.cambiarEstado(EstadoOrdenTrabajo.EN_PROGRESO,null,null);
                if (maquina.getEstadoOperativo()!=EstadoOperativo.FUERA_DE_SERVICIO) maquina.ponerEnMantenimiento();
                maquinas.guardar(maquina);
                orden.restaurarSeguimiento(new SeguimientoMantenimiento(s.version()+1,s.inicioReal()==null?ahora:s.inicioReal(),
                        s.enviadoAt(),s.resultado(),s.pendientes(),s.revisorId(),s.revisadoAt(),s.historialRevision()));
            }
            case GUARDAR, ENVIAR -> {
                orden.guardarAvances(c.informe(),c.materiales());
                String resultado=s.resultado(), pendientes=s.pendientes();
                if(c.accion()==Accion.ENVIAR) {
                    if (!Set.of("COMPLETO","INCOMPLETO").contains(Objects.toString(c.resultado(),"")))
                        throw new IllegalArgumentException("Selecciona el resultado técnico.");
                    if ("INCOMPLETO".equals(c.resultado()) && (c.pendientes()==null || c.pendientes().trim().length()<10))
                        throw new IllegalArgumentException("Explica las actividades pendientes o impedimentos (mínimo 10 caracteres).");
                    orden.cambiarEstado(EstadoOrdenTrabajo.EN_REVISION,c.informe(),c.materiales());
                    resultado=c.resultado(); pendientes=c.pendientes();
                }
                // Una máquina histórica que aún figuraba operativa tampoco se reactiva por enviar o guardar.
                if(maquina.getEstadoOperativo()==EstadoOperativo.OPERATIVA) { maquina.ponerEnMantenimiento(); maquinas.guardar(maquina); }
                orden.restaurarSeguimiento(new SeguimientoMantenimiento(s.version()+1,s.inicioReal(),
                        c.accion()==Accion.ENVIAR?ahora:s.enviadoAt(),resultado,pendientes,s.revisorId(),s.revisadoAt(),s.historialRevision()));
            }
            case APROBAR, DEVOLVER -> {
                orden=revisiones.resolverRevision(empresa,id,c.accion()==Accion.APROBAR,c.comentario());
                var historial=Objects.toString(s.historialRevision(),"") + ahora+" · "+actor+" · "+c.accion()+" · "+Objects.toString(c.comentario(),"")+"\n";
                orden.restaurarSeguimiento(new SeguimientoMantenimiento(s.version()+1,s.inicioReal(),s.enviadoAt(),s.resultado(),s.pendientes(),actor,ahora,historial));
                if(maquina.getEstadoOperativo()==EstadoOperativo.OPERATIVA) { maquina.ponerEnMantenimiento(); maquinas.guardar(maquina); }
            }
        }
        return ordenes.guardar(orden);
    }
}
