package com.stageflow.repository;

import com.stageflow.domain.entity.RepertorioModelo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RepertorioModeloRepository extends JpaRepository<RepertorioModelo, String> {
    Optional<RepertorioModelo> findByTenantIdAndTipo(String tenantId, String tipo);
}
