package com.maq360.infrastructure.adapter.in.rest.dto.request;

import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * DTO de entrada para registrar una nueva máquina vía API REST.
 * Aplica validaciones sintácticas y de formato con Jakarta Bean Validation.
 */
public record RegistrarMaquinaRequest(

        @NotBlank(message = "El código interno es obligatorio")
        @Size(max = 50, message = "El código interno no puede superar los 50 caracteres")
        String codigoInterno,

        @NotBlank(message = "El nombre de la máquina es obligatorio")
        @Size(max = 120, message = "El nombre no puede superar los 120 caracteres")
        String nombre,

        @NotBlank(message = "La marca es obligatoria")
        @Size(max = 80, message = "La marca no puede superar los 80 caracteres")
        String marca,

        @NotBlank(message = "El modelo es obligatorio")
        @Size(max = 80, message = "El modelo no puede superar los 80 caracteres")
        String modelo,

        @Size(max = 100, message = "El número de serie no puede superar los 100 caracteres")
        String numeroSerie,

        @NotNull(message = "El año de fabricación es obligatorio")
        @Min(value = 1900, message = "El año de fabricación debe ser mayor o igual a 1900")
        Integer anioFabricacion,

        @NotBlank(message = "La ubicación en planta es obligatoria")
        @Size(max = 150, message = "La ubicación no puede superar los 150 caracteres")
        String ubicacion,

        LocalDate fechaAdquisicion,

        String descripcion,

        EstadoOperativo estadoOperativo,

        Criticidad criticidad
) {
}
