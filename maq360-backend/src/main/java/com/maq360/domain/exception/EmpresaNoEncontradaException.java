package com.maq360.domain.exception;

import java.util.UUID;

public class EmpresaNoEncontradaException extends RuntimeException {

    public EmpresaNoEncontradaException(UUID id) {
        super("No se encontró la empresa con identificador: " + id);
    }
}
