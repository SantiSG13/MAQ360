package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Entidad JPA: Mapeo de la tabla 'maquinas' en PostgreSQL (Supabase).
 * 
 * Esta clase pertenece a la INFRAESTRUCTURA.
 * Aplica restricciones relacionales de base de datos, tipos SQL e índices.
 */
@Entity
@Table(
    name = "maquinas",
    uniqueConstraints = {
        // Regla 1: El código interno es único por empresa
        @UniqueConstraint(
            name = "uk_maquinas_empresa_codigo",
            columnNames = {"empresa_id", "codigo_interno"}
        ),
        // Regla 2: El número de serie (si existe) es único por empresa
        @UniqueConstraint(
            name = "uk_maquinas_empresa_serie",
            columnNames = {"empresa_id", "numero_serie"}
        )
    },
    indexes = {
        // Índice para agilizar consultas filtradas por empresa
        @Index(name = "idx_maquinas_empresa_id", columnList = "empresa_id"),
        // Índice único para búsquedas ultrarrápidas mediante QR público
        @Index(name = "idx_maquinas_qr", columnList = "identificador_publico_qr", unique = true)
    }
)
public class MaquinaEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "empresa_id", nullable = false, updatable = false)
    private UUID empresaId;

    @Column(name = "codigo_interno", nullable = false, length = 50)
    private String codigoInterno;

    @Column(name = "nombre", nullable = false, length = 120)
    private String nombre;

    @Column(name = "marca", nullable = false, length = 80)
    private String marca;

    @Column(name = "modelo", nullable = false, length = 80)
    private String modelo;

    @Column(name = "numero_serie", length = 100)
    private String numeroSerie;

    @Column(name = "anio_fabricacion", nullable = false)
    private Integer anioFabricacion;

    @Column(name = "ubicacion", nullable = false, length = 150)
    private String ubicacion;

    @Column(name = "fecha_adquisicion")
    private LocalDate fechaAdquisicion;

    @Column(name = "descripcion", columnDefinition = "TEXT")
    private String descripcion;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado_operativo", nullable = false, length = 30)
    private EstadoOperativo estadoOperativo;

    @Enumerated(EnumType.STRING)
    @Column(name = "criticidad", nullable = false, length = 20)
    private Criticidad criticidad;

    @Column(name = "identificador_publico_qr", nullable = false, unique = true, updatable = false)
    private UUID identificadorPublicoQR;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Constructor vacío requerido obligatoriamente por JPA / Hibernate.
     */
    public MaquinaEntity() {
    }

    /**
     * Constructor completo para crear instancias desde el adaptador.
     */
    public MaquinaEntity(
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

    // Getters y Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getEmpresaId() {
        return empresaId;
    }

    public void setEmpresaId(UUID empresaId) {
        this.empresaId = empresaId;
    }

    public String getCodigoInterno() {
        return codigoInterno;
    }

    public void setCodigoInterno(String codigoInterno) {
        this.codigoInterno = codigoInterno;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getMarca() {
        return marca;
    }

    public void setMarca(String marca) {
        this.marca = marca;
    }

    public String getModelo() {
        return modelo;
    }

    public void setModelo(String modelo) {
        this.modelo = modelo;
    }

    public String getNumeroSerie() {
        return numeroSerie;
    }

    public void setNumeroSerie(String numeroSerie) {
        this.numeroSerie = numeroSerie;
    }

    public Integer getAnioFabricacion() {
        return anioFabricacion;
    }

    public void setAnioFabricacion(Integer anioFabricacion) {
        this.anioFabricacion = anioFabricacion;
    }

    public String getUbicacion() {
        return ubicacion;
    }

    public void setUbicacion(String ubicacion) {
        this.ubicacion = ubicacion;
    }

    public LocalDate getFechaAdquisicion() {
        return fechaAdquisicion;
    }

    public void setFechaAdquisicion(LocalDate fechaAdquisicion) {
        this.fechaAdquisicion = fechaAdquisicion;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public EstadoOperativo getEstadoOperativo() {
        return estadoOperativo;
    }

    public void setEstadoOperativo(EstadoOperativo estadoOperativo) {
        this.estadoOperativo = estadoOperativo;
    }

    public Criticidad getCriticidad() {
        return criticidad;
    }

    public void setCriticidad(Criticidad criticidad) {
        this.criticidad = criticidad;
    }

    public UUID getIdentificadorPublicoQR() {
        return identificadorPublicoQR;
    }

    public void setIdentificadorPublicoQR(UUID identificadorPublicoQR) {
        this.identificadorPublicoQR = identificadorPublicoQR;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
