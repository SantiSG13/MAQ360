import { apiRequest } from './apiClient';

export const maquinaService = {
  async listar() {
    const response = await apiRequest('/maquinas', { method: 'GET' });
    return response.data;
  },

  async consultarRelacionadas(ids) {
    const unicos = [...new Set(ids.filter(Boolean))];
    const resultados = await Promise.allSettled(unicos.map((id) => maquinaService.obtenerPorId(id)));
    return resultados.flatMap((resultado) => resultado.status === 'fulfilled' ? [resultado.value] : []);
  },

  async obtenerPorId(id) {
    const response = await apiRequest(`/maquinas/${id}`, { method: 'GET' });
    return response.data;
  },

  async registrar(datos) {
    const response = await apiRequest('/maquinas', {
      method: 'POST',
      body: datos,
    });
    return response.data;
  },

  async actualizar(id, datos) {
    const response = await apiRequest(`/maquinas/${id}`, {
      method: 'PUT',
      body: datos,
    });
    return response.data;
  },

  async cambiarEstado(id, estadoOperativo) {
    const response = await apiRequest(`/maquinas/${id}/estado`, {
      method: 'PATCH',
      body: { estadoOperativo },
    });
    return response.data;
  },

  async eliminar(id) {
    const response = await apiRequest(`/maquinas/${id}`, { method: 'DELETE' });
    return response.data;
  },

  async obtenerPasaportePorQR(qrId) {
    const response = await apiRequest(`/maquinas/qr/${qrId}`, {
      method: 'GET',
      skipAuth: true,
    });
    return response.data;
  },
};
