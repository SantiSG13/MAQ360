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

    public MaquinaJpaAdapter(SpringDataMaquinaRepository repository) {
        this.repository = repository;
    }

    @Override
    public Maquina guardar(Maquina maquina) {
        MaquinaEntity entity = toEntity(maquina);
        MaquinaEntity guardada = repository.save(entity);
        return toDomain(guardada);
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
