package com.maq360.domain.model;

/**
 * Representa el estado operacional actual de una máquina en planta.
 * 
 * - OPERATIVA: La máquina está funcionando con normalidad en producción.
 * - EN_MANTENIMIENTO: La máquina está en intervención técnica (preventiva o correctiva).
 * - FUERA_DE_SERVICIO: La máquina está detenida por falla grave, baja temporal o a la espera de repuestos.
 */
public enum EstadoOperativo {
    OPERATIVA,
    EN_ESPERA_MANTENIMIENTO,
    EN_MANTENIMIENTO,
    FUERA_DE_SERVICIO
}
