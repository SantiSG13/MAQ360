package com.maq360.domain.port.in;

import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.Maquina;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Puerto de Entrada: Caso de uso para actualizar los datos generales de una máquina.
 */
public interface ActualizarMaquinaUseCase {

    /**
     * Actualiza la información técnica y administrativa de una máquina existente,
     * validando que pertenezca a la empresa y que no genere duplicados.
     */
    Maquina actualizar(ActualizarMaquinaCommand command);

    /**
     * Objeto inmutable que transporta los datos necesarios para actualizar una máquina.
     */
    record ActualizarMaquinaCommand(
            UUID maquinaId,
            UUID empresaId,
            String codigoInterno,
            String nombre,
            String marca,
            String modelo,
            String numeroSerie,
            Integer anioFabricacion,
            String ubicacion,
            LocalDate fechaAdquisicion,
            String descripcion,
            Criticidad criticidad
    ) {
    }
}
