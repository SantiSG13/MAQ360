package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.RolUsuario;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Persiste los nombres definitivos y permite leer los nombres históricos
 * JEFE y ADMIN_SISTEMA durante la transición de datos existente.
 */
@Converter
public class RolUsuarioConverter implements AttributeConverter<RolUsuario, String> {

    @Override
    public String convertToDatabaseColumn(RolUsuario rol) {
        return rol == null ? null : rol.name();
    }

    @Override
    public RolUsuario convertToEntityAttribute(String valor) {
        if (valor == null) return null;
        return switch (valor) {
            case "JEFE" -> RolUsuario.ADMINISTRADOR;
            case "ADMIN_SISTEMA" -> RolUsuario.SUPER_ADMIN;
            default -> RolUsuario.valueOf(valor);
        };
    }
}
