package com.maq360.domain.port.out;

import com.maq360.domain.model.MantenimientoPreventivo;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MantenimientoPreventivoRepositoryPort {
    MantenimientoPreventivo guardar(MantenimientoPreventivo plan);
    void eliminar(UUID id);
    Optional<MantenimientoPreventivo> buscarPorId(UUID id);
    Optional<MantenimientoPreventivo> buscarPorOrdenActivaId(UUID ordenId);
    List<MantenimientoPreventivo> listarPorEmpresa(UUID empresaId);
}
