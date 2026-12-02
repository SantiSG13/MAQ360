package com.maq360.domain.exception;

/**
 * Excepción de dominio lanzada cuando se intenta registrar o actualizar
 * una máquina con un código interno que ya existe dentro de la misma empresa.
 */
public class CodigoInternoDuplicadoException extends RuntimeException {

    public CodigoInternoDuplicadoException(String codigoInterno) {
        super("Ya existe una máquina registrada en la empresa con el código interno: " + codigoInterno);
    }
}
