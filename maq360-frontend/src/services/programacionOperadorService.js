import { apiRequest } from './apiClient';

export const programacionOperadorService = {
  async listar() {
    const response = await apiRequest('/programacion-operadores', { method: 'GET' });
    return response.data;
  },
  async obtenerMiHorario() {
    const response = await apiRequest('/programacion-operadores/mi-horario', { method: 'GET' });
    return response.data;
  },
  async guardar(operadorId, datos) {
    const response = await apiRequest(`/programacion-operadores/${operadorId}`, { method: 'PUT', body: datos });
    return response.data;
  },
};
