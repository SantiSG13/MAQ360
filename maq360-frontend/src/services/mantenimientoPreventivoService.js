import { apiRequest } from './apiClient';

export const mantenimientoPreventivoService = {
  async listar() { const response = await apiRequest('/preventivos', { method: 'GET' }); return response.data; },
  async listarMios() { const response = await apiRequest('/preventivos/mis-mantenimientos', { method: 'GET' }); return response.data; },
  async crear(datos) { const response = await apiRequest('/preventivos', { method: 'POST', body: datos }); return response.data; },
  async actualizar(id, datos) { const response = await apiRequest(`/preventivos/${id}`, { method: 'PUT', body: datos }); return response.data; },
  async cambiarActivo(id, activo) { const response = await apiRequest(`/preventivos/${id}/estado`, { method: 'PATCH', body: { activo } }); return response.data; },
  async generarOrden(id) { const response = await apiRequest(`/preventivos/${id}/orden`, { method: 'POST' }); return response.data; },
};
