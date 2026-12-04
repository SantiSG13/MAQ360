package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.MantenimientoPreventivo;
import com.maq360.domain.port.out.MantenimientoPreventivoRepositoryPort;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class MantenimientoPreventivoJpaAdapter implements MantenimientoPreventivoRepositoryPort {
    private final SpringDataMantenimientoPreventivoRepository repository;
    public MantenimientoPreventivoJpaAdapter(SpringDataMantenimientoPreventivoRepository repository){this.repository=repository;}
    @Override public MantenimientoPreventivo guardar(MantenimientoPreventivo p){return toDomain(repository.save(toEntity(p)));}
    @Override public void eliminar(UUID id){repository.deleteById(id);}
    @Override public Optional<MantenimientoPreventivo> buscarPorId(UUID id){return repository.findById(id).map(this::toDomain);}
    @Override public Optional<MantenimientoPreventivo> buscarPorOrdenActivaId(UUID id){return repository.findByOrdenActivaId(id).map(this::toDomain);}
    @Override public List<MantenimientoPreventivo> listarPorEmpresa(UUID empresaId){return repository.findByEmpresaIdOrderByProximaFechaAsc(empresaId).stream().map(this::toDomain).toList();}
    private MantenimientoPreventivoEntity toEntity(MantenimientoPreventivo p){return new MantenimientoPreventivoEntity(p.getId(),p.getEmpresaId(),p.getMaquinaId(),p.getTecnicoId(),p.getCreadoPorId(),p.getNombre(),p.getInstrucciones(),p.getIntervaloDias(),p.getProximaFecha(),p.isActivo(),p.getOrdenActivaId(),p.getUltimoMantenimientoAt(),p.getCreatedAt(),p.getUpdatedAt());}
    private MantenimientoPreventivo toDomain(MantenimientoPreventivoEntity e){return MantenimientoPreventivo.reconstituir(e.getId(),e.getEmpresaId(),e.getMaquinaId(),e.getTecnicoId(),e.getCreadoPorId(),e.getNombre(),e.getInstrucciones(),e.getIntervaloDias(),e.getProximaFecha(),e.isActivo(),e.getOrdenActivaId(),e.getUltimoMantenimientoAt(),e.getCreatedAt(),e.getUpdatedAt());}
}
