package com.maq360.domain.port.in;

import com.maq360.domain.model.Empresa;

import java.util.List;
import java.util.UUID;

/**
 * Puerto de Entrada: Administración global de empresas por parte de SUPER_ADMIN.
 */
public interface GestionarEmpresasAdminUseCase {

    List<Empresa> listarTodas();

    Empresa cambiarEstado(UUID empresaId, boolean activa);
}
