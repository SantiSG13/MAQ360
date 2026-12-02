package com.maq360.domain.exception;

public class NitDuplicadoException extends RuntimeException {

    public NitDuplicadoException(String nit) {
        super("Ya existe una empresa registrada con el NIT: " + nit);
    }
}
