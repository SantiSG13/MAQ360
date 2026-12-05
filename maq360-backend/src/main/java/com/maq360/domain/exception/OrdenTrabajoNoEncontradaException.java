package com.maq360.domain.exception;

import java.util.UUID;

public class OrdenTrabajoNoEncontradaException extends RuntimeException {
    public OrdenTrabajoNoEncontradaException(UUID id) {
        super("No se encontró la orden de trabajo con identificador: " + id);
    }
}
