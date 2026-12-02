package com.maq360.domain.exception;

/**
 * Excepción de dominio lanzada cuando se intenta registrar o actualizar
 * una máquina con un número de serie que ya existe dentro de la misma empresa.
 */
public class NumeroSerieDuplicadoException extends RuntimeException {

    public NumeroSerieDuplicadoException(String numeroSerie) {
        super("Ya existe una máquina registrada en la empresa con el número de serie: " + numeroSerie);
    }
}
