package com.stageflow.repository;

import com.stageflow.domain.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, String> {

    Optional<Usuario> findByEmail(String email);

    Optional<Usuario> findByEmailIgnoreCase(String email);

    Optional<Usuario> findByNomeIgnoreCase(String nome);

    Optional<Usuario> findByEmailIgnoreCaseOrNomeIgnoreCase(String email, String nome);

    boolean existsByEmail(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByNomeIgnoreCase(String nome);

    List<Usuario> findByTenantId(String tenantId);
}
