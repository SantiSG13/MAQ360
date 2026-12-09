import { apiRequest } from './apiClient';

export const ordenTrabajoService = {
  async continuar(id,datos){const r=await apiRequest('/ordenes/'+id+'/intervencion/continuaciones',{method:'POST',body:datos});return r.data;},
  async intervenir(id, datos) {
    const response = await apiRequest('/ordenes/' + id + '/intervencion', { method: 'PATCH', body: datos });
    return response.data;
  },
  async listar() {
    const response = await apiRequest('/ordenes', { method: 'GET' });
    return response.data;
  },
  async crear(datos) {
    const response = await apiRequest('/ordenes', { method: 'POST', body: datos });
    return response.data;
  },
  async asignar(id, empleadoId) {
    const response = await apiRequest(`/ordenes/${id}/asignacion`, { method: 'PATCH', body: { empleadoId } });
    return response.data;
  },
  async cambiarEstado(id, estado, informe, materialesUsados = '') {
    const response = await apiRequest(`/ordenes/${id}/estado`, { method: 'PATCH', body: { estado, informe, materialesUsados } });
    return response.data;
  },
  async cancelar(id) {
    const response = await apiRequest(`/ordenes/${id}/cancelar`, { method: 'PATCH' });
    return response.data;
  },
  async revisar(id, aprobado, comentario) {
    const response = await apiRequest(`/ordenes/${id}/revision`, { method: 'PATCH', body: { aprobado, comentario } });
    return response.data;
  },
};
