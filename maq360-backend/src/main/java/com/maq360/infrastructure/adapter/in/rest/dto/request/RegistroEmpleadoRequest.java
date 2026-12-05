package com.maq360.infrastructure.adapter.in.rest.dto.request;

import com.maq360.domain.model.RolUsuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegistroEmpleadoRequest(
        @NotBlank(message = "El NIT de la empresa es obligatorio")
        @Size(max = 50, message = "El NIT no puede superar los 50 caracteres")
        String nitEmpresa,

        @NotBlank(message = "El nombre completo es obligatorio")
        @Size(max = 120, message = "El nombre no puede superar los 120 caracteres")
        String nombreCompleto,

        @NotBlank(message = "El correo electrónico es obligatorio")
        @Email(message = "El correo electrónico no tiene un formato válido")
        @Size(max = 150, message = "El correo electrónico no puede superar los 150 caracteres")
        String email,

        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres")
        String password,

        @NotNull(message = "Selecciona si eres operario o técnico")
        RolUsuario rol
) {
}
