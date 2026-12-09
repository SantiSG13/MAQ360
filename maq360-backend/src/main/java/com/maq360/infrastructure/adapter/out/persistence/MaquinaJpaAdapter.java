package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.Maquina;
import com.maq360.domain.port.out.MaquinaRepositoryPort;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Adaptador de Salida para Persistencia de Maquinaria.
 * 
 * Implementa el puerto MaquinaRepositoryPort usando Spring Data JPA.
 * Traduce entre el Modelo de Dominio (Maquina) y la Entidad JPA (MaquinaEntity).
 */
@Component
public class MaquinaJpaAdapter implements MaquinaRepositoryPort {

    private final SpringDataMaquinaRepository repository;
    private final SpringDataOrdenTrabajoRepository ordenes;
    private final SpringDataMantenimientoPreventivoRepository preventivos;
    private final SpringDataProgramacionOperadorRepository programaciones;
    private final SpringDataReporteOperarioRepository reportes;

    public MaquinaJpaAdapter(SpringDataMaquinaRepository repository,
                             SpringDataOrdenTrabajoRepository ordenes,
                             SpringDataMantenimientoPreventivoRepository preventivos,
                             SpringDataProgramacionOperadorRepository programaciones,
                             SpringDataReporteOperarioRepository reportes) {
        this.repository = repository;
        this.ordenes = ordenes;
        this.preventivos = preventivos;
        this.programaciones = programaciones;
        this.reportes = reportes;
    }

    @Override public boolean tieneProgramaciones(UUID empresa, UUID maquina) { return programaciones.existsByEmpresaIdAndMaquinaId(empresa,maquina); }

    @Override
    public Maquina guardar(Maquina maquina) {
        MaquinaEntity entity = toEntity(maquina);
        MaquinaEntity guardada = repository.save(entity);
        return toDomain(guardada);
    }

    @Override
    public void eliminar(UUID id) {
        var maquina = repository.findById(id).orElseThrow();
        UUID empresaId = maquina.getEmpresaId();
        if (ordenes.existsByEmpresaIdAndMaquinaId(empresaId, id))
            throw new IllegalArgumentException("No se puede eliminar: la máquina conserva órdenes e historial asociados.");
        if (preventivos.existsByEmpresaIdAndMaquinaId(empresaId, id))
            throw new IllegalArgumentException("No se puede eliminar: primero elimina o reasigna los planes preventivos asociados.");
        if (programaciones.existsByEmpresaIdAndMaquinaId(empresaId, id))
            throw new IllegalArgumentException("No se puede eliminar: primero quita la máquina de los horarios de operadores.");
        if (reportes.existsByEmpresaIdAndMaquinaId(empresaId, id))
            throw new IllegalArgumentException("No se puede eliminar: la máquina tiene reportes asociados.");
        repository.delete(maquina);
    }

    @Override
    public Optional<Maquina> buscarParaActualizar(UUID id, UUID empresaId) {
        return repository.findByIdForUpdate(id, empresaId).map(this::toDomain);
    }

    @Override
    public Optional<Maquina> buscarPorId(UUID id) {
        return repository.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<Maquina> buscarPorIdentificadorPublicoQR(UUID identificadorPublicoQR) {
        return repository.findByIdentificadorPublicoQR(identificadorPublicoQR).map(this::toDomain);
    }

    @Override
    public List<Maquina> listarPorEmpresa(UUID empresaId) {
        return repository.findByEmpresaId(empresaId)
                .stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public boolean existePorEmpresaIdYCodigoInterno(UUID empresaId, String codigoInterno) {
        return repository.existsByEmpresaIdAndCodigoInterno(empresaId, codigoInterno);
    }

    @Override
    public boolean existePorEmpresaIdYNumeroSerie(UUID empresaId, String numeroSerie) {
        if (numeroSerie == null || numeroSerie.isBlank()) {
            return false;
        }
        return repository.existsByEmpresaIdAndNumeroSerie(empresaId, numeroSerie);
    }

    // =========================================================================
    // Mappers: Métodos de traducción bidireccional Dominio ⇄ Entidad JPA
    // =========================================================================

    private MaquinaEntity toEntity(Maquina domain) {
        return new MaquinaEntity(
                domain.getId(),
                domain.getEmpresaId(),
                domain.getCodigoInterno(),
                domain.getNombre(),
                domain.getMarca(),
                domain.getModelo(),
                domain.getNumeroSerie(),
                domain.getAnioFabricacion(),
                domain.getUbicacion(),
                domain.getFechaAdquisicion(),
                domain.getDescripcion(),
                domain.getEstadoOperativo(),
                domain.getCriticidad(),
                domain.getIdentificadorPublicoQR(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    private Maquina toDomain(MaquinaEntity entity) {
        return Maquina.reconstituir(
                entity.getId(),
                entity.getEmpresaId(),
                entity.getCodigoInterno(),
                entity.getNombre(),
                entity.getMarca(),
                entity.getModelo(),
                entity.getNumeroSerie(),
                entity.getAnioFabricacion(),
                entity.getUbicacion(),
                entity.getFechaAdquisicion(),
                entity.getDescripcion(),
                entity.getEstadoOperativo(),
                entity.getCriticidad(),
                entity.getIdentificadorPublicoQR(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
