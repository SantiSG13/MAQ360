package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class UsuarioJpaAdapter implements UsuarioRepositoryPort {

    private final SpringDataUsuarioRepository repository;

    public UsuarioJpaAdapter(SpringDataUsuarioRepository repository) {
        this.repository = repository;
    }

    @Override
    public Usuario guardar(Usuario usuario) {
        UsuarioEntity entity = toEntity(usuario);
        UsuarioEntity guardado = repository.save(entity);
        return toDomain(guardado);
    }

    @Override
    public Optional<Usuario> buscarPorId(UUID id) {
        return repository.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<Usuario> buscarParaActualizar(UUID id) {
        return repository.buscarParaActualizar(id).map(this::toDomain);
    }

    @Override
    public Optional<Usuario> buscarPorEmail(String email) {
        if (email == null) {
            return Optional.empty();
        }
        return repository.findByEmail(email.trim().toLowerCase()).map(this::toDomain);
    }

    @Override
    public List<Usuario> listarPorEmpresa(UUID empresaId) {
        return repository.findByEmpresaId(empresaId).stream().map(this::toDomain).toList();
    }

    @Override
    public List<Usuario> listarTodos() {
        return repository.findAll().stream().map(this::toDomain).toList();
    }

    @Override
    public long contar() {
        return repository.count();
    }

    @Override
    public boolean existePorEmail(String email) {
        if (email == null) {
            return false;
        }
        return repository.existsByEmail(email.trim().toLowerCase());
    }

    @Override
    public boolean existePorRol(RolUsuario rol) {
        if (rol == RolUsuario.SUPER_ADMIN) {
            return repository.existsSuperAdminIncludingLegacyRole();
        }
        return repository.existsByRol(rol);
    }

    private UsuarioEntity toEntity(Usuario domain) {
        return new UsuarioEntity(
                domain.getId(),
                domain.getEmpresaId(),
                domain.getNombreCompleto(),
                domain.getEmail(),
                domain.getPasswordHash(),
                domain.getRol(),
                domain.isActivo(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    private Usuario toDomain(UsuarioEntity entity) {
        return Usuario.reconstituir(
                entity.getId(),
                entity.getEmpresaId(),
                entity.getNombreCompleto(),
                entity.getEmail(),
                entity.getPasswordHash(),
                entity.getRol(),
                entity.isActivo(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
