package com.maq360.application.service;

import com.maq360.domain.port.in.ConsultarEstadisticasPlataformaUseCase;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;

public class EstadisticasPlataformaService implements ConsultarEstadisticasPlataformaUseCase {
    private final EmpresaRepositoryPort empresas;
    private final UsuarioRepositoryPort usuarios;

    public EstadisticasPlataformaService(EmpresaRepositoryPort empresas, UsuarioRepositoryPort usuarios) {
        this.empresas = empresas;
        this.usuarios = usuarios;
    }

    @Override
    public Estadisticas consultar() {
        return new Estadisticas(empresas.contar(), usuarios.contar());
    }
}
