package com.maq360.domain.port.out;

/**
 * Puerto de Salida: Codificador de contraseñas.
 * Permite que la capa de aplicación cifre y verifique contraseñas
 * sin depender directamente de Spring Security (BCrypt).
 */
public interface PasswordEncoderPort {

    String encode(String rawPassword);

    boolean matches(String rawPassword, String encodedPassword);
}
