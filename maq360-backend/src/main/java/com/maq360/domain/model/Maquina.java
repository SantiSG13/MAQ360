package com.maq360.domain.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.Objects;
import java.util.UUID;

/**
 * Entidad del Modelo de Dominio: Maquina.
 * 
 * Representa un activo industrial dentro de una empresa.
 * Esta clase es POJO puro (Plain Old Java Object), desacoplada
 * de frameworks web y de persistencia relacional.
 */
public class Maquina {

    private final UUID id;
    private final UUID empresaId;
    private String codigoInterno;
    private String nombre;
    private String marca;
    private String modelo;
    private String numeroSerie;
    private Integer anioFabricacion;
    private String ubicacion;
    private LocalDate fechaAdquisicion;
    private String descripcion;
    private EstadoOperativo estadoOperativo;
    private Criticidad criticidad;
    private final UUID identificadorPublicoQR;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /**
     * Constructor completo (privado para forzar el uso de métodos factoría).
     */
    private Maquina(
            UUID id,
            UUID empresaId,
            String codigoInterno,
            String nombre,
            String marca,
            String modelo,
            String numeroSerie,
            Integer anioFabricacion,
            String ubicacion,
            LocalDate fechaAdquisicion,
            String descripcion,
            EstadoOperativo estadoOperativo,
            Criticidad criticidad,
            UUID identificadorPublicoQR,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.empresaId = empresaId;
        this.codigoInterno = codigoInterno;
        this.nombre = nombre;
        this.marca = marca;
        this.modelo = modelo;
        this.numeroSerie = numeroSerie;
        this.anioFabricacion = anioFabricacion;
        this.ubicacion = ubicacion;
        this.fechaAdquisicion = fechaAdquisicion;
        this.descripcion = descripcion;
        this.estadoOperativo = estadoOperativo;
        this.criticidad = criticidad;
        this.identificadorPublicoQR = identificadorPublicoQR;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Método factoría para CREAR una NUEVA máquina en el sistema.
     * Genera automáticamente los identificadores (interno y público QR)
     * y los timestamps de auditoría.
     */
    public static Maquina crear(
            UUID empresaId,
            String codigoInterno,
            String nombre,
            String marca,
            String modelo,
            String numeroSerie,
            Integer anioFabricacion,
            String ubicacion,
            LocalDate fechaAdquisicion,
            String descripcion,
            EstadoOperativo estadoOperativo,
            Criticidad criticidad
    ) {
        validarCamposObligatorios(empresaId, codigoInterno, nombre, marca, modelo, anioFabricacion, ubicacion);

        EstadoOperativo estadoInicial = (estadoOperativo != null) ? estadoOperativo : EstadoOperativo.OPERATIVA;
        Criticidad criticidadInicial = (criticidad != null) ? criticidad : Criticidad.MEDIA;
        LocalDateTime ahora = LocalDateTime.now();

        return new Maquina(
                UUID.randomUUID(),
                empresaId,
                codigoInterno.trim(),
                nombre.trim(),
                marca.trim(),
                modelo.trim(),
                (numeroSerie != null && !numeroSerie.isBlank()) ? numeroSerie.trim() : null,
                anioFabricacion,
                ubicacion.trim(),
                fechaAdquisicion,
                (descripcion != null && !descripcion.isBlank()) ? descripcion.trim() : null,
                estadoInicial,
                criticidadInicial,
                UUID.randomUUID(), // Identificador público QR seguro, diferente del ID interno
                ahora,
                ahora
        );
    }

    /**
     * Método factoría para RECONSTITUIR una máquina existente desde la base de datos.
     * Se usa en los adaptadores de persistencia (Infrastructure).
     */
    public static Maquina reconstituir(
            UUID id,
            UUID empresaId,
            String codigoInterno,
            String nombre,
            String marca,
            String modelo,
            String numeroSerie,
            Integer anioFabricacion,
            String ubicacion,
            LocalDate fechaAdquisicion,
            String descripcion,
            EstadoOperativo estadoOperativo,
            Criticidad criticidad,
            UUID identificadorPublicoQR,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        return new Maquina(
                id,
                empresaId,
                codigoInterno,
                nombre,
                marca,
                modelo,
                numeroSerie,
                anioFabricacion,
                ubicacion,
                fechaAdquisicion,
                descripcion,
                estadoOperativo,
                criticidad,
                identificadorPublicoQR,
                createdAt,
                updatedAt
        );
    }

    // =========================================================================
    // Métodos de Comportamiento del Negocio (Entidad Rica)
    // =========================================================================

    /**
     * Actualiza la información técnica y administrativa de la máquina.
     */
    public void actualizarDatosGenerales(
            String codigoInterno,
            String nombre,
            String marca,
            String modelo,
            String numeroSerie,
            Integer anioFabricacion,
            String ubicacion,
            LocalDate fechaAdquisicion,
            String descripcion,
            Criticidad criticidad
    ) {
        validarCamposObligatorios(this.empresaId, codigoInterno, nombre, marca, modelo, anioFabricacion, ubicacion);

        this.codigoInterno = codigoInterno.trim();
        this.nombre = nombre.trim();
        this.marca = marca.trim();
        this.modelo = modelo.trim();
        this.numeroSerie = (numeroSerie != null && !numeroSerie.isBlank()) ? numeroSerie.trim() : null;
        this.anioFabricacion = anioFabricacion;
        this.ubicacion = ubicacion.trim();
        this.fechaAdquisicion = fechaAdquisicion;
        this.descripcion = (descripcion != null && !descripcion.isBlank()) ? descripcion.trim() : null;
        if (criticidad != null) {
            this.criticidad = criticidad;
        }
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * Pone la máquina en estado de mantenimiento técnico.
     */
    public void ponerEnEsperaMantenimiento() { this.estadoOperativo = EstadoOperativo.EN_ESPERA_MANTENIMIENTO; this.updatedAt = LocalDateTime.now(); }

    public void ponerEnMantenimiento() {
        this.estadoOperativo = EstadoOperativo.EN_MANTENIMIENTO;
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * Detiene la máquina por falla o deshabilitación.
     */
    public void marcarFueraDeServicio() {
        this.estadoOperativo = EstadoOperativo.FUERA_DE_SERVICIO;
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * Reactiva la máquina para operación normal en planta.
     */
    public void reactivarOperacion() {
        this.estadoOperativo = EstadoOperativo.OPERATIVA;
        this.updatedAt = LocalDateTime.now();
    }

    // =========================================================================
    // Validaciones de Invariantes del Dominio
    // =========================================================================

    private static void validarCamposObligatorios(
            UUID empresaId,
            String codigoInterno,
            String nombre,
            String marca,
            String modelo,
            Integer anioFabricacion,
            String ubicacion
    ) {
        Objects.requireNonNull(empresaId, "La máquina debe pertenecer obligatoriamente a una empresa.");

        if (codigoInterno == null || codigoInterno.isBlank()) {
            throw new IllegalArgumentException("El código interno de la máquina es obligatorio.");
        }
        if (nombre == null || nombre.isBlank()) {
            throw new IllegalArgumentException("El nombre de la máquina es obligatorio.");
        }
        if (marca == null || marca.isBlank()) {
            throw new IllegalArgumentException("La marca de la máquina es obligatoria.");
        }
        if (modelo == null || modelo.isBlank()) {
            throw new IllegalArgumentException("El modelo de la máquina es obligatorio.");
        }
        if (ubicacion == null || ubicacion.isBlank()) {
            throw new IllegalArgumentException("La ubicación de la máquina en planta es obligatoria.");
        }
        if (anioFabricacion == null) {
            throw new IllegalArgumentException("El año de fabricación es obligatorio.");
        }

        int anioActual = Year.now().getValue();
        if (anioFabricacion < 1900 || anioFabricacion > anioActual) {
            throw new IllegalArgumentException("El año de fabricación debe estar entre 1900 y " + anioActual + ".");
        }
    }

    // =========================================================================
    // Getters (Solo lectura para preservar la encapsulación)
    // =========================================================================

    public UUID getId() {
        return id;
    }

    public UUID getEmpresaId() {
        return empresaId;
    }

    public String getCodigoInterno() {
        return codigoInterno;
    }

    public String getNombre() {
        return nombre;
    }

    public String getMarca() {
        return marca;
    }

    public String getModelo() {
        return modelo;
    }

    public String getNumeroSerie() {
        return numeroSerie;
    }

    public Integer getAnioFabricacion() {
        return anioFabricacion;
    }

    public String getUbicacion() {
        return ubicacion;
    }

    public LocalDate getFechaAdquisicion() {
        return fechaAdquisicion;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public EstadoOperativo getEstadoOperativo() {
        return estadoOperativo;
    }

    public Criticidad getCriticidad() {
        return criticidad;
    }

    public UUID getIdentificadorPublicoQR() {
        return identificadorPublicoQR;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
