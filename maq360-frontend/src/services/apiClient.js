/*
  apiClient.js
  ============
  Cliente HTTP centralizado basado en fetch().
  Adjunta automáticamente el token JWT (Authorization: Bearer <token>)
  almacenado en localStorage cuando la petición requiere autenticación.
*/

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';
export const TOKEN_STORAGE_KEY = 'maq360_token';

export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function apiRequest(endpoint, { method = 'GET', body, skipAuth = false } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (!skipAuth) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const config = {
    method,
    headers,
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, config);
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor de MAQ360. Verifica que el backend esté iniciado en el puerto 8080.',
      0
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detalles = payload?.fieldErrors
      ? Object.values(payload.fieldErrors).join(' ')
      : '';
    throw new ApiError(
      [payload?.message, detalles].filter(Boolean).join('. ') || `Error inesperado del servidor (${response.status})`,
      response.status,
      payload?.fieldErrors || null
    );
  }

  return payload;
}
