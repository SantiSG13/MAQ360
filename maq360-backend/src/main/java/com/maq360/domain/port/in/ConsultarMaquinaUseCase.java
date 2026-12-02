package com.maq360.domain.port.in;

import com.maq360.domain.model.Maquina;

import java.util.List;
import java.util.UUID;

/**
 * Puerto de Entrada: Casos de uso para consultar máquinas.
 */
public interface ConsultarMaquinaUseCase {

    /**
     * Lista todas las máquinas pertenecientes a una empresa específica.
     */
    List<Maquina> listarPorEmpresa(UUID empresaId);

    /**
     * Busca una máquina por su ID interno, verificando que pertenezca a la empresa indicada.
     */
    Maquina buscarPorId(UUID maquinaId, UUID empresaId);

    /**
     * Busca una máquina por su identificador público QR (Pasaporte Digital).
     * No requiere empresaId porque está pensado para escaneo público mediante código QR.
     */
    Maquina buscarPorIdentificadorPublicoQR(UUID identificadorPublicoQR);
}
