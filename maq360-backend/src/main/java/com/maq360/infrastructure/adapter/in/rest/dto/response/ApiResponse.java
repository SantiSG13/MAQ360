package com.maq360.infrastructure.adapter.in.rest.dto.response;

import java.time.LocalDateTime;

/**
 * Estructura uniforme para todas las respuestas exitosas de la API REST.
 */
public record ApiResponse<T>(
        int status,
        String message,
        T data,
        LocalDateTime timestamp
) {
    public static <T> ApiResponse<T> ok(String message, T data) {
        return new ApiResponse<>(200, message, data, LocalDateTime.now());
    }

    public static <T> ApiResponse<T> created(String message, T data) {
        return new ApiResponse<>(201, message, data, LocalDateTime.now());
    }
}
