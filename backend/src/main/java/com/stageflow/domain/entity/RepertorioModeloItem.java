package com.stageflow.domain.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "tb_repertorio_modelo_itens", uniqueConstraints = {
    @UniqueConstraint(name = "uk_modelo_musica", columnNames = {"modelo_id", "musica_id"})
})
public class RepertorioModeloItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "modelo_id", nullable = false)
    private String modeloId;

    @Column(name = "bloco_id")
    private String blocoId;

    @Column(name = "musica_id", nullable = false)
    private String musicaId;

    @Column(nullable = false)
    private Integer ordem;

    @Column(name = "is_reserva", nullable = false)
    private Boolean isReserva = false;

    public RepertorioModeloItem() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getModeloId() { return modeloId; }
    public void setModeloId(String modeloId) { this.modeloId = modeloId; }

    public String getBlocoId() { return blocoId; }
    public void setBlocoId(String blocoId) { this.blocoId = blocoId; }

    public String getMusicaId() { return musicaId; }
    public void setMusicaId(String musicaId) { this.musicaId = musicaId; }

    public Integer getOrdem() { return ordem; }
    public void setOrdem(Integer ordem) { this.ordem = ordem; }

    public Boolean getIsReserva() { return isReserva; }
    public void setIsReserva(Boolean isReserva) { this.isReserva = isReserva; }
}
