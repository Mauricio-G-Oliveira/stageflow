package com.stageflow.repository;

import com.stageflow.domain.entity.EventoRepertorioItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EventoRepertorioItemRepository extends JpaRepository<EventoRepertorioItem, String> {
    List<EventoRepertorioItem> findByEventoIdOrderByOrdemAsc(String eventoId);
    List<EventoRepertorioItem> findByMusicaId(String musicaId);
    void deleteByEventoId(String eventoId);
}
