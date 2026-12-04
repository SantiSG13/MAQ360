package com.maq360.domain.port.in;

import java.util.UUID;

/** Caso de uso para eliminar un activo de la empresa autenticada. */
public interface EliminarMaquinaUseCase {
    void eliminar(UUID maquinaId, UUID empresaId);
}
