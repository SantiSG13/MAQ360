package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.Empresa;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class EmpresaJpaAdapter implements EmpresaRepositoryPort {

    private final SpringDataEmpresaRepository repository;

    public EmpresaJpaAdapter(SpringDataEmpresaRepository repository) {
        this.repository = repository;
    }

    @Override
    public Empresa guardar(Empresa empresa) {
        EmpresaEntity entity = toEntity(empresa);
        EmpresaEntity guardada = repository.save(entity);
        return toDomain(guardada);
    }

    @Override
    public Optional<Empresa> buscarPorId(UUID id) {
        return repository.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<Empresa> buscarPorNit(String nit) {
        if (nit == null) {
            return Optional.empty();
        }
        return repository.findByNit(nit.trim()).map(this::toDomain);
    }

    @Override
    public List<Empresa> listarTodas() {
        return repository.findAll().stream().map(this::toDomain).toList();
    }

    @Override
    public long contar() {
        return repository.count();
    }

    @Override
    public boolean existePorNit(String nit) {
        return repository.existsByNit(nit);
    }

    private EmpresaEntity toEntity(Empresa domain) {
        return new EmpresaEntity(
                domain.getId(),
                domain.getNombre(),
                domain.getNit(),
                domain.getTelefono(),
                domain.getDireccion(),
                domain.isActiva(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    private Empresa toDomain(EmpresaEntity entity) {
        return Empresa.reconstituir(
                entity.getId(),
                entity.getNombre(),
                entity.getNit(),
                entity.getTelefono(),
                entity.getDireccion(),
                entity.isActiva(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
