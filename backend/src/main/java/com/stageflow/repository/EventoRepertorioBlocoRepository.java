package com.stageflow.repository;

import com.stageflow.domain.entity.EventoRepertorioBloco;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EventoRepertorioBlocoRepository extends JpaRepository<EventoRepertorioBloco, String> {
    List<EventoRepertorioBloco> findByEventoIdOrderByOrdemAsc(String eventoId);
    void deleteByEventoId(String eventoId);
}
