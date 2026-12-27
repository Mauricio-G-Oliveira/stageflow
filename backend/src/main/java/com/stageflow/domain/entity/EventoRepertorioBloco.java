package com.stageflow.domain.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "tb_evento_repertorio_blocos")
public class EventoRepertorioBloco {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "evento_id", nullable = false)
    private String eventoId;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private Integer ordem;

    public EventoRepertorioBloco() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEventoId() { return eventoId; }
    public void setEventoId(String eventoId) { this.eventoId = eventoId; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public Integer getOrdem() { return ordem; }
    public void setOrdem(Integer ordem) { this.ordem = ordem; }
}
