package com.maq360.infrastructure.adapter.out.persistence;

import com.maq360.domain.model.RolUsuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SpringDataUsuarioRepository extends JpaRepository<UsuarioEntity, UUID> {

    Optional<UsuarioEntity> findByEmail(String email);

    List<UsuarioEntity> findByEmpresaId(UUID empresaId);

    boolean existsByEmail(String email);

    boolean existsByRol(RolUsuario rol);

    @Query(value = "select exists (select 1 from usuarios where rol in ('SUPER_ADMIN', 'ADMIN_SISTEMA'))", nativeQuery = true)
    boolean existsSuperAdminIncludingLegacyRole();
}
