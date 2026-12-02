package com.maq360.domain.port.out;

import com.maq360.domain.model.Usuario;

/**
 * Puerto de Salida: Generador de tokens de autenticación (JWT).
 * Desacopla la capa de aplicación de la librería específica de JWT.
 */
public interface TokenProviderPort {

    String generarToken(Usuario usuario);
}
