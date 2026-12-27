package com.stageflow.domain.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "tb_evento_repertorio_itens", uniqueConstraints = {
    @UniqueConstraint(name = "uk_evento_musica", columnNames = {"evento_id", "musica_id"})
})
public class EventoRepertorioItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "evento_id", nullable = false)
    private String eventoId;

    @Column(name = "bloco_id")
    private String blocoId;

    @Column(name = "musica_id", nullable = false)
    private String musicaId;

    @Column(nullable = false)
    private Integer ordem;

    @Column(name = "is_reserva", nullable = false)
    private Boolean isReserva = false;

    @Column(name = "is_pedido_cliente", nullable = false)
    private Boolean isPedidoCliente = false;

    public EventoRepertorioItem() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEventoId() { return eventoId; }
    public void setEventoId(String eventoId) { this.eventoId = eventoId; }

    public String getBlocoId() { return blocoId; }
    public void setBlocoId(String blocoId) { this.blocoId = blocoId; }

    public String getMusicaId() { return musicaId; }
    public void setMusicaId(String musicaId) { this.musicaId = musicaId; }

    public Integer getOrdem() { return ordem; }
    public void setOrdem(Integer ordem) { this.ordem = ordem; }

    public Boolean getIsReserva() { return isReserva; }
    public void setIsReserva(Boolean isReserva) { this.isReserva = isReserva; }

    public Boolean getIsPedidoCliente() { return isPedidoCliente; }
    public void setIsPedidoCliente(Boolean isPedidoCliente) { this.isPedidoCliente = isPedidoCliente; }
}
