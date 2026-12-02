package com.maq360.domain.exception;

import java.util.UUID;

public class UsuarioNoEncontradoException extends RuntimeException {

    public UsuarioNoEncontradoException(UUID id) {
        super("No se encontró el usuario con identificador: " + id);
    }
}
