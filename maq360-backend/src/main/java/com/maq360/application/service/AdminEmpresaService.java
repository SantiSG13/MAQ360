package com.maq360.application.service;

import com.maq360.domain.exception.EmpresaNoEncontradaException;
import com.maq360.domain.model.Empresa;
import com.maq360.domain.port.in.GestionarEmpresasAdminUseCase;
import com.maq360.domain.port.out.EmpresaRepositoryPort;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Servicio de Aplicación: Administración global de empresas para SUPER_ADMIN.
 */
public class AdminEmpresaService implements GestionarEmpresasAdminUseCase {

    private final EmpresaRepositoryPort empresaRepository;

    public AdminEmpresaService(EmpresaRepositoryPort empresaRepository) {
        this.empresaRepository = Objects.requireNonNull(empresaRepository);
    }

    @Override
    public List<Empresa> listarTodas() {
        return empresaRepository.listarTodas();
    }

    @Override
    public Empresa cambiarEstado(UUID empresaId, boolean activa) {
        Objects.requireNonNull(empresaId, "El identificador de empresa es obligatorio.");

        Empresa empresa = empresaRepository.buscarPorId(empresaId)
                .orElseThrow(() -> new EmpresaNoEncontradaException(empresaId));

        if (activa) {
            empresa.activar();
        } else {
            empresa.desactivar();
        }

        return empresaRepository.guardar(empresa);
    }
}
