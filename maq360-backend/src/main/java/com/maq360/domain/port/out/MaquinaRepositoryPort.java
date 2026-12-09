package com.maq360.domain.port.out;

import com.maq360.domain.model.Maquina;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Puerto de Salida: Repositorio de Maquinaria.
 * 
 * Define las operaciones de persistencia que el Dominio requiere.
 * Esta interfaz pertenece al DOMINIO. No sabe nada de bases de datos,
 * SQL ni Hibernate.
 */
public interface MaquinaRepositoryPort {

    /**
     * Guarda una máquina nueva o actualiza una existente.
     */
    Maquina guardar(Maquina maquina);

    void eliminar(UUID id);
    boolean tieneProgramaciones(UUID empresaId, UUID maquinaId);

    Optional<Maquina> buscarParaActualizar(UUID id, UUID empresaId);

    /**
     * Busca una máquina por su identificador interno único.
     */
    Optional<Maquina> buscarPorId(UUID id);

    /**
     * Busca una máquina por su identificador público QR (para el pasaporte digital).
     */
    Optional<Maquina> buscarPorIdentificadorPublicoQR(UUID identificadorPublicoQR);

    /**
     * Lista todas las máquinas que pertenecen a una empresa específica (aislamiento multi-empresa).
     */
    List<Maquina> listarPorEmpresa(UUID empresaId);

    /**
     * Valida si ya existe una máquina con el mismo código interno dentro de la empresa.
     */
    boolean existePorEmpresaIdYCodigoInterno(UUID empresaId, String codigoInterno);

    /**
     * Valida si ya existe una máquina con el mismo número de serie dentro de la empresa.
     */
    boolean existePorEmpresaIdYNumeroSerie(UUID empresaId, String numeroSerie);
}
