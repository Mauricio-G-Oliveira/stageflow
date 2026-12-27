package com.stageflow.repository;

import com.stageflow.domain.entity.RepertorioModeloBloco;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RepertorioModeloBlocoRepository extends JpaRepository<RepertorioModeloBloco, String> {
    List<RepertorioModeloBloco> findByModeloIdOrderByOrdemAsc(String modeloId);
    void deleteByModeloId(String modeloId);
}
