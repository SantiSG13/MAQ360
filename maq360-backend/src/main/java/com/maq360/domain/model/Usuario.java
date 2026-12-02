package com.maq360.domain.model;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Entidad del Modelo de Dominio: Usuario.
 *
 * Modela a cualquier persona que accede a MAQ360:
 * - SUPER_ADMIN (sin empresaId)
 * - ADMINISTRADOR, OPERARIO y TECNICO (pertenecientes obligatoriamente a una empresa)
 */
public class Usuario {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final UUID id;
    private final UUID empresaId;
    private String nombreCompleto;
    private String email;
    private String passwordHash;
    private RolUsuario rol;
    private boolean activo;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private Usuario(
            UUID id,
            UUID empresaId,
            String nombreCompleto,
            String email,
            String passwordHash,
            RolUsuario rol,
            boolean activo,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.empresaId = empresaId;
        this.nombreCompleto = nombreCompleto;
        this.email = email;
        this.passwordHash = passwordHash;
        this.rol = rol;
        this.activo = activo;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Crea un usuario perteneciente a una empresa (ADMINISTRADOR, OPERARIO o TECNICO).
     */
    public static Usuario crearUsuarioEmpresa(
            UUID empresaId,
            String nombreCompleto,
            String email,
            String passwordHash,
            RolUsuario rol
    ) {
        Objects.requireNonNull(empresaId, "Todo usuario de empresa debe tener un empresaId asignado.");
        Objects.requireNonNull(rol, "El rol del usuario es obligatorio.");

        if (rol == RolUsuario.SUPER_ADMIN) {
            throw new IllegalArgumentException("Un SUPER_ADMIN no puede asociarse a una empresa cliente.");
        }

        return crearInterno(empresaId, nombreCompleto, email, passwordHash, rol);
    }

    /** Crea una solicitud de acceso de empleado pendiente de aprobación del jefe. */
    public static Usuario crearSolicitudUsuarioEmpresa(
            UUID empresaId,
            String nombreCompleto,
            String email,
            String passwordHash,
            RolUsuario rol
    ) {
        Objects.requireNonNull(empresaId, "Todo usuario de empresa debe tener una empresa asignada.");
        Objects.requireNonNull(rol, "El rol del usuario es obligatorio.");
        if (rol != RolUsuario.OPERARIO && rol != RolUsuario.TECNICO) {
            throw new IllegalArgumentException("Las solicitudes solo están disponibles para operarios o técnicos.");
        }
        return crearInterno(empresaId, nombreCompleto, email, passwordHash, rol, false);
    }

    /**
     * Crea el usuario administrador global de la plataforma (SUPER_ADMIN).
     */
    public static Usuario crearSuperAdmin(
            String nombreCompleto,
            String email,
            String passwordHash
    ) {
        return crearInterno(null, nombreCompleto, email, passwordHash, RolUsuario.SUPER_ADMIN);
    }

    /**
     * Reconstituye un usuario desde la base de datos.
     */
    public static Usuario reconstituir(
            UUID id,
            UUID empresaId,
            String nombreCompleto,
            String email,
            String passwordHash,
            RolUsuario rol,
            boolean activo,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        return new Usuario(id, empresaId, nombreCompleto, email, passwordHash, rol, activo, createdAt, updatedAt);
    }

    private static Usuario crearInterno(
            UUID empresaId,
            String nombreCompleto,
            String email,
            String passwordHash,
            RolUsuario rol
    ) {
        return crearInterno(empresaId, nombreCompleto, email, passwordHash, rol, true);
    }

    private static Usuario crearInterno(
            UUID empresaId,
            String nombreCompleto,
            String email,
            String passwordHash,
            RolUsuario rol,
            boolean activo
    ) {
        if (nombreCompleto == null || nombreCompleto.isBlank()) {
            throw new IllegalArgumentException("El nombre completo es obligatorio.");
        }
        if (email == null || email.isBlank() || !EMAIL_PATTERN.matcher(email.trim()).matches()) {
            throw new IllegalArgumentException("El correo electrónico no tiene un formato válido.");
        }
        if (passwordHash == null || passwordHash.isBlank()) {
            throw new IllegalArgumentException("La contraseña cifrada es obligatoria.");
        }

        LocalDateTime ahora = LocalDateTime.now();
        return new Usuario(
                UUID.randomUUID(),
                empresaId,
                nombreCompleto.trim(),
                email.trim().toLowerCase(),
                passwordHash,
                rol,
                activo,
                ahora,
                ahora
        );
    }

    public void activar() {
        this.activo = true;
        this.updatedAt = LocalDateTime.now();
    }

    public void desactivar() {
        this.activo = false;
        this.updatedAt = LocalDateTime.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getEmpresaId() {
        return empresaId;
    }

    public String getNombreCompleto() {
        return nombreCompleto;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public RolUsuario getRol() {
        return rol;
    }

    public boolean isActivo() {
        return activo;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
