package com.maq360.domain.port.in;

import com.maq360.domain.model.EstadoOperativo;
import com.maq360.domain.model.Maquina;

import java.util.UUID;

/**
 * Puerto de Entrada: Caso de uso para cambiar el estado operativo de una máquina.
 */
public interface CambiarEstadoMaquinaUseCase {

    /**
     * Cambia el estado operativo de una máquina perteneciente a una empresa.
     */
    Maquina cambiarEstado(UUID maquinaId, UUID empresaId, EstadoOperativo nuevoEstado);
}
