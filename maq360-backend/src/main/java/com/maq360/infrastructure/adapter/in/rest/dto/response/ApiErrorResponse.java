package com.maq360.infrastructure.adapter.in.rest.dto.response;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Estructura uniforme para todas las respuestas de error de la API REST.
 */
public record ApiErrorResponse(
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors,
        LocalDateTime timestamp
) {
    public static ApiErrorResponse of(int status, String error, String message, String path) {
        return new ApiErrorResponse(status, error, message, path, null, LocalDateTime.now());
    }

    public static ApiErrorResponse withFieldErrors(
            int status,
            String error,
            String message,
            String path,
            Map<String, String> fieldErrors
    ) {
        return new ApiErrorResponse(status, error, message, path, fieldErrors, LocalDateTime.now());
    }
}
