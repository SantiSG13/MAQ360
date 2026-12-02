package com.maq360.domain.model;

/**
 * Define el nivel de impacto de la máquina en la línea de producción.
 * Permite priorizar órdenes de trabajo, alertas y planes de mantenimiento.
 * 
 * - BAJA: Su detención no afecta el flujo productivo principal.
 * - MEDIA: Afecta parcialmente la capacidad productiva o genera cuellos de botella menores.
 * - ALTA: Máquina crítica. Su parada detiene completamente una línea o genera pérdidas críticas.
 */
public enum Criticidad {
    BAJA,
    MEDIA,
    ALTA
}
