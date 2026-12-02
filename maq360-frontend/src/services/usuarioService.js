import { apiRequest } from './apiClient';

export const usuarioService = {
  async listarEquipo() {
    const response = await apiRequest('/usuarios', { method: 'GET' });
    return response.data;
  },

  async crearEmpleado(datos) {
    const response = await apiRequest('/usuarios', {
      method: 'POST',
      body: datos,
    });
    return response.data;
  },

  async cambiarEstado(id, activo) {
    const response = await apiRequest(`/usuarios/${id}/estado`, {
      method: 'PATCH',
      body: { activo },
    });
    return response.data;
  },
};
