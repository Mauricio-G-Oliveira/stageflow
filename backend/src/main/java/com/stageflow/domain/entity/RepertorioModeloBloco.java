package com.stageflow.domain.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "tb_repertorio_modelo_blocos")
public class RepertorioModeloBloco {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "modelo_id", nullable = false)
    private String modeloId;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private Integer ordem;

    public RepertorioModeloBloco() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getModeloId() { return modeloId; }
    public void setModeloId(String modeloId) { this.modeloId = modeloId; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public Integer getOrdem() { return ordem; }
    public void setOrdem(Integer ordem) { this.ordem = ordem; }
}
