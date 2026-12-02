import { apiRequest } from './apiClient';

export const adminEmpresaService = {
  async listarTodas() {
    const response = await apiRequest('/admin/empresas', { method: 'GET' });
    return response.data;
  },

  async cambiarEstado(id, activa) {
    const response = await apiRequest(`/admin/empresas/${id}/estado`, {
      method: 'PATCH',
      body: { activo: activa },
    });
    return response.data;
  },
};
