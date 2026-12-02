package com.maq360.domain.exception;

import java.util.UUID;

/**
 * Excepción de dominio lanzada cuando no se encuentra una máquina
 * o cuando la máquina no pertenece a la empresa que realiza la consulta.
 */
public class MaquinaNoEncontradaException extends RuntimeException {

    public MaquinaNoEncontradaException(UUID maquinaId) {
        super("No se encontró la máquina con identificador: " + maquinaId);
    }

    public MaquinaNoEncontradaException(String mensaje) {
        super(mensaje);
    }
}
