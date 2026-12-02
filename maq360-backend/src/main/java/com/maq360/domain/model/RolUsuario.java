package com.maq360.domain.model;

/**
 * Roles de usuario dentro de MAQ360.
 *
 * - SUPER_ADMIN: Administrador global de la plataforma MAQ360.
 * - ADMINISTRADOR: Administrador de una empresa cliente.
 * - OPERARIO: Empleado que trabaja directamente operando las máquinas (consulta y reporta fallas).
 * - TECNICO: Empleado de mantenimiento (atiende fallas, mantenimientos y órdenes de trabajo).
 */
public enum RolUsuario {
    SUPER_ADMIN,
    ADMINISTRADOR,
    OPERARIO,
    TECNICO
}
