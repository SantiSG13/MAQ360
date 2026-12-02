package com.maq360.domain.model;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Entidad del Modelo de Dominio: Empresa.
 *
 * Representa una pequeña empresa industrial cliente de MAQ360.
 * Cada empresa mantiene sus máquinas, usuarios y registros aislados.
 */
public class Empresa {

    private final UUID id;
    private String nombre;
    private String nit;
    private String telefono;
    private String direccion;
    private boolean activa;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private Empresa(
            UUID id,
            String nombre,
            String nit,
            String telefono,
            String direccion,
            boolean activa,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.nombre = nombre;
        this.nit = nit;
        this.telefono = telefono;
        this.direccion = direccion;
        this.activa = activa;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Método factoría para crear una nueva empresa.
     */
    public static Empresa crear(String nombre, String nit, String telefono, String direccion) {
        validarDatos(nombre, nit);
        LocalDateTime ahora = LocalDateTime.now();

        return new Empresa(
                UUID.randomUUID(),
                nombre.trim(),
                nit.trim(),
                normalizarOpcional(telefono),
                normalizarOpcional(direccion),
                true,
                ahora,
                ahora
        );
    }

    /**
     * Método factoría para reconstituir una empresa desde la persistencia.
     */
    public static Empresa reconstituir(
            UUID id,
            String nombre,
            String nit,
            String telefono,
            String direccion,
            boolean activa,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        return new Empresa(id, nombre, nit, telefono, direccion, activa, createdAt, updatedAt);
    }

    public void actualizarDatos(String nombre, String nit, String telefono, String direccion) {
        validarDatos(nombre, nit);
        this.nombre = nombre.trim();
        this.nit = nit.trim();
        this.telefono = normalizarOpcional(telefono);
        this.direccion = normalizarOpcional(direccion);
        this.updatedAt = LocalDateTime.now();
    }

    public void activar() {
        this.activa = true;
        this.updatedAt = LocalDateTime.now();
    }

    public void desactivar() {
        this.activa = false;
        this.updatedAt = LocalDateTime.now();
    }

    private static void validarDatos(String nombre, String nit) {
        if (nombre == null || nombre.isBlank()) {
            throw new IllegalArgumentException("El nombre de la empresa es obligatorio.");
        }
        if (nit == null || nit.isBlank()) {
            throw new IllegalArgumentException("El NIT o identificador fiscal de la empresa es obligatorio.");
        }
    }

    private static String normalizarOpcional(String valor) {
        return (valor != null && !valor.isBlank()) ? valor.trim() : null;
    }

    public UUID getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getNit() {
        return nit;
    }

    public String getTelefono() {
        return telefono;
    }

    public String getDireccion() {
        return direccion;
    }

    public boolean isActiva() {
        return activa;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
