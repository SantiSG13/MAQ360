package com.maq360.domain.port.in;

import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;
import com.maq360.domain.model.Maquina;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Puerto de Entrada: Caso de uso para registrar una nueva máquina en el sistema.
 */
public interface RegistrarMaquinaUseCase {

    /**
     * Registra una nueva máquina validando las reglas de unicidad dentro de la empresa.
     */
    Maquina registrar(RegistrarMaquinaCommand command);

    /**
     * Objeto inmutable (Java Record) que transporta los datos necesarios
     * para ejecutar el caso de uso de registro de máquina.
     */
    record RegistrarMaquinaCommand(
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
            EstadoOperativo estadoOperativo,
            Criticidad criticidad
    ) {
    }
}
