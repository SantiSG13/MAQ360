package com.maq360.domain.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

/** Orden de trabajo de una empresa; la lógica de acceso vive en el caso de uso. */
public class OrdenTrabajo {
    private final UUID id;
    private final UUID empresaId;
    private final UUID maquinaId;
    private UUID asignadoAId;
    private final UUID creadoPorId;
    private final TipoOrdenTrabajo tipo;
    private final String titulo;
    private final String descripcion;
    private final PrioridadOrdenTrabajo prioridad;
    private EstadoOrdenTrabajo estado;
    private LocalDate fechaInicio;
    private LocalDate fechaLimite;
    private SeguimientoMantenimiento seguimiento = SeguimientoMantenimiento.vacio();
    private UUID mantenimientoAnteriorId;
    public UUID getMantenimientoAnteriorId(){ return mantenimientoAnteriorId; }
    public void restaurarMantenimientoAnterior(UUID id){
        if(this.id.equals(id) || mantenimientoAnteriorId!=null && !mantenimientoAnteriorId.equals(id)) throw new IllegalArgumentException("Vínculo de continuación inválido.");
        mantenimientoAnteriorId=id;
    }
    private String informe;
    private String comentarioRevision;
    private String materialesUsados;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime completedAt;

    private OrdenTrabajo(UUID id, UUID empresaId, UUID maquinaId, UUID asignadoAId, UUID creadoPorId,
                         TipoOrdenTrabajo tipo, String titulo, String descripcion, PrioridadOrdenTrabajo prioridad,
                         EstadoOrdenTrabajo estado, LocalDate fechaInicio, LocalDate fechaLimite, String informe, String comentarioRevision,
                         LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime completedAt, String materialesUsados) {
        this.id = id; this.empresaId = empresaId; this.maquinaId = maquinaId; this.asignadoAId = asignadoAId;
        this.creadoPorId = creadoPorId; this.tipo = tipo; this.titulo = titulo; this.descripcion = descripcion;
        this.prioridad = prioridad; this.estado = estado; this.fechaInicio = fechaInicio; this.fechaLimite = fechaLimite; this.informe = informe; this.comentarioRevision = comentarioRevision;
        this.createdAt = createdAt; this.updatedAt = updatedAt; this.completedAt = completedAt;
        this.materialesUsados = materialesUsados;
    }

    public static OrdenTrabajo crear(UUID empresaId, UUID maquinaId, UUID asignadoAId, UUID creadoPorId,
                                     TipoOrdenTrabajo tipo, String titulo, String descripcion,
                                     PrioridadOrdenTrabajo prioridad, LocalDate fechaInicio, LocalDate fechaLimite) {
        Objects.requireNonNull(empresaId, "La orden debe pertenecer a una empresa.");
        Objects.requireNonNull(creadoPorId, "Debe identificarse quién creó la orden.");
        Objects.requireNonNull(tipo, "El tipo de orden es obligatorio.");
        Objects.requireNonNull(prioridad, "La prioridad es obligatoria.");
        if (titulo == null || titulo.isBlank()) throw new IllegalArgumentException("El título de la orden es obligatorio.");
        if (descripcion == null || descripcion.isBlank()) throw new IllegalArgumentException("Describe el trabajo o la novedad.");
        LocalDateTime ahora = LocalDateTime.now();
        return new OrdenTrabajo(UUID.randomUUID(), empresaId, maquinaId, asignadoAId, creadoPorId, tipo,
                titulo.trim(), descripcion.trim(), prioridad, EstadoOrdenTrabajo.PENDIENTE, fechaInicio, fechaLimite, null, null, ahora, ahora, null, null);
    }

    public static OrdenTrabajo reconstituir(UUID id, UUID empresaId, UUID maquinaId, UUID asignadoAId,
                                             UUID creadoPorId, TipoOrdenTrabajo tipo, String titulo,
                                             String descripcion, PrioridadOrdenTrabajo prioridad,
                                             EstadoOrdenTrabajo estado, LocalDate fechaInicio, LocalDate fechaLimite, String informe, String comentarioRevision,
                                             LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime completedAt, String materialesUsados) {
        return new OrdenTrabajo(id, empresaId, maquinaId, asignadoAId, creadoPorId, tipo, titulo, descripcion,
                prioridad, estado, fechaInicio, fechaLimite, informe, comentarioRevision, createdAt, updatedAt, completedAt, materialesUsados);
    }

    public void asignar(UUID usuarioId) {
        if (estado != EstadoOrdenTrabajo.PENDIENTE) throw new IllegalArgumentException("Solo puedes asignar órdenes pendientes.");
        this.asignadoAId = Objects.requireNonNull(usuarioId, "Selecciona un empleado.");
        this.updatedAt = LocalDateTime.now();
    }

    public void cambiarEstado(EstadoOrdenTrabajo nuevoEstado, String informe, String materialesUsados) {
        Objects.requireNonNull(nuevoEstado, "El nuevo estado es obligatorio.");
        boolean transicionValida = switch (estado) {
            case PENDIENTE -> nuevoEstado == EstadoOrdenTrabajo.EN_PROGRESO;
            case EN_PROGRESO -> nuevoEstado == EstadoOrdenTrabajo.BLOQUEADA || nuevoEstado == EstadoOrdenTrabajo.EN_REVISION;
            case BLOQUEADA -> nuevoEstado == EstadoOrdenTrabajo.EN_PROGRESO;
            case EN_REVISION, COMPLETADA, CANCELADA -> false;
        };
        if (!transicionValida) throw new IllegalArgumentException("La orden no puede cambiar de " + estado + " a " + nuevoEstado + ".");
        if ((nuevoEstado == EstadoOrdenTrabajo.BLOQUEADA || nuevoEstado == EstadoOrdenTrabajo.EN_REVISION)
                && (informe == null || informe.isBlank())) {
            throw new IllegalArgumentException("Añade un informe para bloquear o completar la orden.");
        }
        this.estado = nuevoEstado;
        this.informe = informe == null || informe.isBlank() ? this.informe : informe.trim();
        if (nuevoEstado == EstadoOrdenTrabajo.EN_REVISION) {
            this.materialesUsados = materialesUsados == null || materialesUsados.isBlank() ? null : materialesUsados.trim();
        }
        this.updatedAt = LocalDateTime.now();
        this.completedAt = null;
    }

    public void resolverRevision(boolean aprobado, String comentario) {
        if (estado != EstadoOrdenTrabajo.EN_REVISION)
            throw new IllegalArgumentException("Solo puedes revisar una orden enviada a revisión.");
        if (!aprobado && (comentario == null || comentario.isBlank()))
            throw new IllegalArgumentException("Describe qué debe corregirse antes de devolver la orden.");
        this.comentarioRevision = aprobado ? null : comentario.trim();
        this.estado = aprobado ? EstadoOrdenTrabajo.COMPLETADA : EstadoOrdenTrabajo.EN_PROGRESO;
        this.updatedAt = LocalDateTime.now();
        this.completedAt = aprobado ? this.updatedAt : null;
    }

    public void cancelar() {
        if (estado == EstadoOrdenTrabajo.COMPLETADA || estado == EstadoOrdenTrabajo.CANCELADA)
            throw new IllegalArgumentException("Una orden finalizada no se puede cancelar.");
        this.estado = EstadoOrdenTrabajo.CANCELADA;
        this.updatedAt = LocalDateTime.now();
    }

    public SeguimientoMantenimiento getSeguimiento() { return seguimiento; }
    public void restaurarSeguimiento(SeguimientoMantenimiento valor) { seguimiento = Objects.requireNonNull(valor); }

    public void guardarAvances(String texto, String materiales) {
        if (estado != EstadoOrdenTrabajo.EN_PROGRESO) throw new IllegalArgumentException("Solo puedes editar un informe en progreso.");
        this.informe = texto;
        this.materialesUsados = materiales;
        this.updatedAt = LocalDateTime.now();
    }

    public UUID getId() { return id; }
    public UUID getEmpresaId() { return empresaId; }
    public UUID getMaquinaId() { return maquinaId; }
    public UUID getAsignadoAId() { return asignadoAId; }
    public UUID getCreadoPorId() { return creadoPorId; }
    public TipoOrdenTrabajo getTipo() { return tipo; }
    public String getTitulo() { return titulo; }
    public String getDescripcion() { return descripcion; }
    public PrioridadOrdenTrabajo getPrioridad() { return prioridad; }
    public EstadoOrdenTrabajo getEstado() { return estado; }
    public LocalDate getFechaInicio() { return fechaInicio; }
    public LocalDate getFechaLimite() { return fechaLimite; }
    public String getInforme() { return informe; }
    public String getComentarioRevision() { return comentarioRevision; }
    public String getMaterialesUsados() { return materialesUsados; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
}
