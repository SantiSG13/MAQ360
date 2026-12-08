package com.maq360.application.service;

import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.exception.OrdenTrabajoNoEncontradaException;
import com.maq360.domain.model.*;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase.CrearOrdenCommand;
import com.maq360.infrastructure.adapter.out.persistence.*;
import com.maq360.infrastructure.adapter.out.persistence.ReporteOperarioEntity.*;
import com.maq360.infrastructure.security.AccesoMaquinaria;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;

@Service
public class GestionReportesService {
    private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");

    private final SpringDataReporteOperarioRepository reportes;
    private final SpringDataMaquinaRepository maquinas;
    private final SpringDataProgramacionOperadorRepository programaciones;
    private final GestionarOrdenesTrabajoUseCase gestionarOrdenes;
    private final AccesoMaquinaria acceso;

    public GestionReportesService(SpringDataReporteOperarioRepository reportes, SpringDataMaquinaRepository maquinas,
                                  SpringDataProgramacionOperadorRepository programaciones,
                                  GestionarOrdenesTrabajoUseCase gestionarOrdenes, AccesoMaquinaria acceso) {
        this.reportes = reportes;
        this.maquinas = maquinas;
        this.programaciones = programaciones;
        this.gestionarOrdenes = gestionarOrdenes;
        this.acceso = acceso;
    }

    public record Nuevo(@NotNull Tipo tipo, UUID maquinaId, @NotBlank @Size(max=150) String asunto,
                        @NotBlank @Size(max=4000) String descripcion, @NotNull PrioridadOrdenTrabajo urgencia) {}
    public record Resolver(@Size(max=4000) String observacion) {}
    public record Convertir(@NotNull UUID maquinaId, @NotNull UUID tecnicoId, @NotNull LocalDate fechaInicio,
                            @NotBlank @Size(max=150) String titulo, @NotBlank @Size(max=4000) String descripcion,
                            @NotNull PrioridadOrdenTrabajo prioridad, @NotNull Set<@NotNull UUID> operariosConfirmados) {}

    public record Reporte(UUID id, UUID autorId, UUID maquinaId, Tipo tipo, Estado estado, PrioridadOrdenTrabajo urgencia,
                          String asunto, String descripcion, LocalDateTime creadoAt, UUID revisorId,
                          LocalDateTime revisadoAt, String observacion, UUID mantenimientoId) {
        static Reporte de(ReporteOperarioEntity r) {
            return new Reporte(r.id, r.autorId, r.maquinaId, r.tipo, r.estado, r.urgencia, r.asunto, r.descripcion,
                    r.creadoAt, r.revisorId, r.revisadoAt, r.observacion, r.mantenimientoId);
        }
    }

    @Transactional(readOnly = true)
    public List<Reporte> listar(UsuarioPrincipal p) {
        var lista = p.rol() == RolUsuario.ADMINISTRADOR
                ? reportes.findByEmpresaIdOrderByCreadoAtDesc(p.empresaId())
                : reportes.findByEmpresaIdAndAutorIdOrderByCreadoAtDesc(p.empresaId(), p.id());
        return lista.stream().map(Reporte::de).toList();
    }

    @Transactional
    public Reporte crear(UsuarioPrincipal p, Nuevo datos) {
        if (datos.tipo() == Tipo.MAQUINARIA) acceso.verificarReporte(p, datos.maquinaId());
        if (datos.maquinaId() != null) {
            if (datos.tipo() == Tipo.INFORMATIVO) acceso.verificarConsulta(p, datos.maquinaId());
            maquinas.findById(datos.maquinaId()).filter(m -> p.empresaId().equals(m.getEmpresaId()))
                    .orElseThrow(() -> new MaquinaNoEncontradaException(datos.maquinaId()));
        }
        return Reporte.de(reportes.save(new ReporteOperarioEntity(p.empresaId(), p.id(), datos.maquinaId(),
                datos.tipo(), datos.urgencia(), datos.asunto(), datos.descripcion(), LocalDateTime.now(BOGOTA))));
    }

    @Transactional
    public Reporte resolver(UsuarioPrincipal p, UUID id, Resolver datos) {
        var reporte = pendiente(p, id);
        reporte.resolver(Estado.INFORMATIVO, p.id(), LocalDateTime.now(BOGOTA), datos.observacion(), null);
        return Reporte.de(reporte);
    }

    @Transactional
    public Reporte convertir(UsuarioPrincipal p, UUID id, Convertir datos) {
        var reporte = pendiente(p, id);
        if (reporte.maquinaId != null && !reporte.maquinaId.equals(datos.maquinaId())) {
            throw new IllegalArgumentException("Conserva la máquina indicada en el reporte.");
        }
        // El alta de órdenes valida al técnico bajo bloqueo antes de reservar la máquina.
        // El bloqueo de máquina serializa las conversiones y las nuevas reservas de turno.
        var orden = gestionarOrdenes.crear(new CrearOrdenCommand(p.empresaId(), p.id(), datos.maquinaId(),
                datos.tecnicoId(), TipoOrdenTrabajo.MANTENIMIENTO, datos.titulo(), datos.descripcion(),
                datos.prioridad(), datos.fechaInicio(), null));
        var maquina = maquinas.findByIdForUpdate(datos.maquinaId(), p.empresaId())
                .orElseThrow(() -> new MaquinaNoEncontradaException(datos.maquinaId()));
        if (maquina.getEstadoOperativo() == EstadoOperativo.EN_MANTENIMIENTO
                || maquina.getEstadoOperativo() == EstadoOperativo.EN_ESPERA_MANTENIMIENTO) {
            throw new IllegalArgumentException("La máquina ya tiene una intervención pendiente o en curso.");
        }
        var afectados = programaciones.bloquearAsignaciones(p.empresaId(), datos.maquinaId());
        var ids = new HashSet<UUID>();
        afectados.forEach(turno -> ids.add(turno.getOperadorId()));
        if (!ids.equals(datos.operariosConfirmados())) {
            throw new IllegalArgumentException("Las asignaciones cambiaron. Actualiza la bandeja y vuelve a confirmar.");
        }
        var ahora = LocalDateTime.now(BOGOTA);
        programaciones.registrarLiberaciones(reporte.id, p.empresaId(), datos.maquinaId(), ahora);
        afectados.forEach(ProgramacionOperadorEntity::liberarMaquina);
        if (maquina.getEstadoOperativo() == EstadoOperativo.OPERATIVA) {
            maquina.setEstadoOperativo(EstadoOperativo.EN_ESPERA_MANTENIMIENTO);
            maquina.setUpdatedAt(ahora);
        }
        reporte.resolver(Estado.CONVERTIDO, p.id(), ahora, null, orden.getId());
        return Reporte.de(reporte);
    }

    private ReporteOperarioEntity pendiente(UsuarioPrincipal p, UUID id) {
        var reporte = reportes.buscarParaActualizar(id, p.empresaId())
                .orElseThrow(() -> new OrdenTrabajoNoEncontradaException(id));
        if (reporte.estado != Estado.PENDIENTE) throw new IllegalArgumentException("El reporte ya fue procesado.");
        return reporte;
    }
}
