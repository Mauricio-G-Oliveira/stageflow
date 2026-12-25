package com.stageflow.repository;

import com.stageflow.domain.entity.EquipamentoBanda;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EquipamentoBandaRepository extends JpaRepository<EquipamentoBanda, String> {
    List<EquipamentoBanda> findByTenantIdOrderByDataCompraDesc(String tenantId);
}
