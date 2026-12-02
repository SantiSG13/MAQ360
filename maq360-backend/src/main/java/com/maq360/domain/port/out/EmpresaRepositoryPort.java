package com.maq360.domain.port.out;

import com.maq360.domain.model.Empresa;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Puerto de Salida: Repositorio de Empresas.
 */
public interface EmpresaRepositoryPort {

    Empresa guardar(Empresa empresa);

    Optional<Empresa> buscarPorId(UUID id);

    Optional<Empresa> buscarPorNit(String nit);

    List<Empresa> listarTodas();

    long contar();

    boolean existePorNit(String nit);
}
