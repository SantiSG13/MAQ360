import { apiRequest } from './apiClient';

const ruta = '/reportes-operarios';

export const reporteOperarioService = {
  async listar() {
    return (await apiRequest(ruta)).data;
  },
  crear(datos) {
    return apiRequest(ruta, { method: 'POST', body: datos });
  },
  resolver(id, observacion) {
    return apiRequest(`${ruta}/${id}/informativo`, { method: 'PATCH', body: { observacion } });
  },
  convertir(id, datos) {
    return apiRequest(`${ruta}/${id}/mantenimiento`, { method: 'POST', body: datos });
  },
};
