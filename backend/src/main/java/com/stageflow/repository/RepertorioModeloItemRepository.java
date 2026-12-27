package com.stageflow.repository;

import com.stageflow.domain.entity.RepertorioModeloItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RepertorioModeloItemRepository extends JpaRepository<RepertorioModeloItem, String> {
    List<RepertorioModeloItem> findByModeloIdOrderByOrdemAsc(String modeloId);
    List<RepertorioModeloItem> findByMusicaId(String musicaId);
    void deleteByModeloId(String modeloId);
}
