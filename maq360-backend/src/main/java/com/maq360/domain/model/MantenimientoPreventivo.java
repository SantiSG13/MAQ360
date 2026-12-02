package com.maq360.domain.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.UUID;

/** Calendario periódico de mantenimiento asociado a un activo de una empresa. */
public class MantenimientoPreventivo {
    private final UUID id;
    private final UUID empresaId;
    private UUID maquinaId;
    private UUID tecnicoId;
    private UUID creadoPorId;
    private String nombre;
    private String instrucciones;
    private int intervaloDias;
    private LocalDate proximaFecha;
    private boolean activo;
    private UUID ordenActivaId;
    private LocalDateTime ultimoMantenimientoAt;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private MantenimientoPreventivo(UUID id, UUID empresaId, UUID maquinaId, UUID tecnicoId, UUID creadoPorId,
                                    String nombre, String instrucciones, int intervaloDias, LocalDate proximaFecha,
                                    boolean activo, UUID ordenActivaId, LocalDateTime ultimoMantenimientoAt,
                                    LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id=id; this.empresaId=empresaId; this.maquinaId=maquinaId; this.tecnicoId=tecnicoId; this.creadoPorId=creadoPorId;
        this.nombre=nombre; this.instrucciones=instrucciones; this.intervaloDias=intervaloDias; this.proximaFecha=proximaFecha;
        this.activo=activo; this.ordenActivaId=ordenActivaId; this.ultimoMantenimientoAt=ultimoMantenimientoAt;
        this.createdAt=createdAt; this.updatedAt=updatedAt;
    }

    public static MantenimientoPreventivo crear(UUID empresaId, UUID maquinaId, UUID tecnicoId, UUID creadorId,
                                                String nombre, String instrucciones, int intervaloDias, LocalDate proximaFecha) {
        validar(maquinaId, tecnicoId, creadorId, nombre, instrucciones, intervaloDias, proximaFecha);
        var ahora = LocalDateTime.now();
        return new MantenimientoPreventivo(UUID.randomUUID(), empresaId, maquinaId, tecnicoId, creadorId,
                nombre.trim(), instrucciones.trim(), intervaloDias, proximaFecha, true, null, null, ahora, ahora);
    }

    public static MantenimientoPreventivo reconstituir(UUID id, UUID empresaId, UUID maquinaId, UUID tecnicoId,
                                                       UUID creadorId, String nombre, String instrucciones, int intervaloDias,
                                                       LocalDate proximaFecha, boolean activo, UUID ordenActivaId,
                                                       LocalDateTime ultimoMantenimientoAt, LocalDateTime createdAt,
                                                       LocalDateTime updatedAt) {
        return new MantenimientoPreventivo(id, empresaId, maquinaId, tecnicoId, creadorId, nombre, instrucciones,
                intervaloDias, proximaFecha, activo, ordenActivaId, ultimoMantenimientoAt, createdAt, updatedAt);
    }

    public void actualizar(UUID maquinaId, UUID tecnicoId, String nombre, String instrucciones, int intervaloDias, LocalDate proximaFecha) {
        if (ordenActivaId != null) throw new IllegalArgumentException("No puedes editar el plan mientras tenga una orden abierta.");
        validar(maquinaId, tecnicoId, creadoPorId, nombre, instrucciones, intervaloDias, proximaFecha);
        this.maquinaId=maquinaId; this.tecnicoId=tecnicoId; this.nombre=nombre.trim(); this.instrucciones=instrucciones.trim();
        this.intervaloDias=intervaloDias; this.proximaFecha=proximaFecha; this.updatedAt=LocalDateTime.now();
    }

    public void cambiarActivo(boolean activo) {
        if (this.activo == activo) return;
        if (!activo && ordenActivaId != null) throw new IllegalArgumentException("Cierra o cancela la orden abierta antes de pausar este plan.");
        this.activo=activo; this.updatedAt=LocalDateTime.now();
    }

    public void cambiarTecnico(UUID tecnicoId) {
        this.tecnicoId=Objects.requireNonNull(tecnicoId); this.updatedAt=LocalDateTime.now();
    }

    public void asociarOrden(UUID ordenId) {
        if (!activo) throw new IllegalArgumentException("Activa el plan antes de crear una orden.");
        if (ordenActivaId != null) throw new IllegalArgumentException("Este plan ya tiene una orden abierta.");
        this.ordenActivaId=Objects.requireNonNull(ordenId); this.updatedAt=LocalDateTime.now();
    }

    public void liberarOrden(UUID ordenId) {
        if (Objects.equals(ordenActivaId, ordenId)) { this.ordenActivaId=null; this.updatedAt=LocalDateTime.now(); }
    }

    public void registrarMantenimientoCompletado(UUID ordenId, LocalDateTime completadoAt) {
        if (!Objects.equals(ordenActivaId, ordenId)) throw new IllegalArgumentException("La orden no pertenece al plan preventivo.");
        LocalDate fechaCierre = completadoAt.toLocalDate();
        long ciclos = Math.max(1, ChronoUnit.DAYS.between(proximaFecha, fechaCierre) / intervaloDias + 1);
        proximaFecha = proximaFecha.plusDays(Math.multiplyExact(ciclos, intervaloDias));
        ultimoMantenimientoAt=completadoAt; ordenActivaId=null; updatedAt=LocalDateTime.now();
    }

    private static void validar(UUID maquinaId, UUID tecnicoId, UUID creadorId, String nombre, String instrucciones,
                                int intervaloDias, LocalDate proximaFecha) {
        Objects.requireNonNull(maquinaId, "Selecciona la máquina del plan.");
        Objects.requireNonNull(tecnicoId, "Asigna un técnico responsable.");
        Objects.requireNonNull(creadorId, "El creador del plan es obligatorio.");
        Objects.requireNonNull(proximaFecha, "Define la próxima fecha de mantenimiento.");
        if (nombre == null || nombre.isBlank()) throw new IllegalArgumentException("El nombre del plan es obligatorio.");
        if (instrucciones == null || instrucciones.isBlank()) throw new IllegalArgumentException("Añade las instrucciones del mantenimiento.");
        if (intervaloDias < 1 || intervaloDias > 3650) throw new IllegalArgumentException("El intervalo debe estar entre 1 y 3650 días.");
    }

    public UUID getId(){return id;} public UUID getEmpresaId(){return empresaId;} public UUID getMaquinaId(){return maquinaId;}
    public UUID getTecnicoId(){return tecnicoId;} public UUID getCreadoPorId(){return creadoPorId;} public String getNombre(){return nombre;}
    public String getInstrucciones(){return instrucciones;} public int getIntervaloDias(){return intervaloDias;}
    public LocalDate getProximaFecha(){return proximaFecha;} public boolean isActivo(){return activo;}
    public UUID getOrdenActivaId(){return ordenActivaId;} public LocalDateTime getUltimoMantenimientoAt(){return ultimoMantenimientoAt;}
    public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;}
}
