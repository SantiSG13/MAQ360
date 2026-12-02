import { apiRequest } from './apiClient';

export const authService = {
  async login(email, password) {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      skipAuth: true,
    });
    return response.data;
  },

  async registrarEmpresa(datos) {
    const response = await apiRequest('/auth/registro-empresa', {
      method: 'POST',
      body: datos,
      skipAuth: true,
    });
    return response.data;
  },

  async registrarEmpleado(datos) {
    const response = await apiRequest('/auth/registro-empleado', {
      method: 'POST',
      body: datos,
      skipAuth: true,
    });
    return response.data;
  },

  async me() {
    const response = await apiRequest('/auth/me', {
      method: 'GET',
    });
    return response.data;
  },
};
