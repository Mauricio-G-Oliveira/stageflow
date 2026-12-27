package com.stageflow.service;

import com.stageflow.domain.entity.*;
import com.stageflow.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RepertorioAbcService {

    private final RepertorioModeloRepository modeloRepo;
    private final RepertorioModeloBlocoRepository modeloBlocoRepo;
    private final RepertorioModeloItemRepository modeloItemRepo;
    private final EventoRepertorioBlocoRepository eventoBlocoRepo;
    private final EventoRepertorioItemRepository eventoItemRepo;
    private final MusicaRepository musicaRepo;
    private final EventoRepository eventoRepo;

    public RepertorioAbcService(
            RepertorioModeloRepository modeloRepo,
            RepertorioModeloBlocoRepository modeloBlocoRepo,
            RepertorioModeloItemRepository modeloItemRepo,
            EventoRepertorioBlocoRepository eventoBlocoRepo,
            EventoRepertorioItemRepository eventoItemRepo,
            MusicaRepository musicaRepo,
            EventoRepository eventoRepo) {
        this.modeloRepo = modeloRepo;
        this.modeloBlocoRepo = modeloBlocoRepo;
        this.modeloItemRepo = modeloItemRepo;
        this.eventoBlocoRepo = eventoBlocoRepo;
        this.eventoItemRepo = eventoItemRepo;
        this.musicaRepo = musicaRepo;
        this.eventoRepo = eventoRepo;
    }

    public record BlocoDto(String id, String nome, int ordem) {}

    public record ItemDto(
            String id,
            String blocoId,
            String musicaId,
            int ordem,
            boolean isReserva,
            boolean isPedidoCliente,
            String titulo,
            String artista,
            String tom,
            String duracao,
            int duracaoSegundos,
            String linkYoutube,
            String statusPreparo,
            String tipos
    ) {}

    public record SalvarBlocoInput(String tempId, String nome, int ordem) {}

    public record SalvarItemInput(
            String blocoRef,
            String musicaId,
            int ordem,
            boolean isReserva,
            boolean isPedidoCliente
    ) {}

    public record SalvarRepertorioRequest(
            String tipoRepertorio,
            List<SalvarBlocoInput> blocos,
            List<SalvarItemInput> itens
    ) {}

    public record ModeloResponse(
            String id,
            String tipo,
            String nome,
            String descricao,
            List<BlocoDto> blocos,
            List<ItemDto> itens,
            int duracaoTotalSegundos
    ) {}

    public record EventoRepertorioResponse(
            String eventoId,
            String eventoTitulo,
            String eventoData,
            String tipoRepertorio,
            int tempoShowMinutos,
            List<BlocoDto> blocos,
            List<ItemDto> itens,
            int duracaoTotalSegundos
    ) {}

    public record UsoMusicaResponse(List<String> modelos, List<String> eventos) {}

    public static String normalizarTipo(String tipo) {
        if (tipo == null) throw new IllegalArgumentException("Tipo de repertório inválido");
        String upper = tipo.trim().toUpperCase();
        if (!upper.equals("A") && !upper.equals("B") && !upper.equals("C")) {
            throw new IllegalArgumentException("Tipo de repertório deve ser A, B ou C");
        }
        return upper;
    }

    public static String nomePadraoModelo(String tipo) {
        return switch (tipo) {
            case "A" -> "Modelo A — Pubs de Rock";
            case "B" -> "Modelo B — Festas Anos 80 / Flashback";
            case "C" -> "Modelo C — Casamentos e Festas Fechadas";
            default -> "Modelo " + tipo;
        };
    }

    @Transactional(readOnly = true)
    public UsoMusicaResponse verificarUsoMusica(String musicaId) {
        List<RepertorioModeloItem> modItens = modeloItemRepo.findByMusicaId(musicaId);
        List<String> modelos = modItens.stream()
                .map(RepertorioModeloItem::getModeloId)
                .distinct()
                .map(mid -> modeloRepo.findById(mid).map(RepertorioModelo::getNome).orElse("Modelo"))
                .toList();

        List<EventoRepertorioItem> evtItens = eventoItemRepo.findByMusicaId(musicaId);
        List<String> eventos = evtItens.stream()
                .map(EventoRepertorioItem::getEventoId)
                .distinct()
                .map(eid -> eventoRepo.findById(eid).map(Evento::getTitulo).orElse("Evento"))
                .toList();

        return new UsoMusicaResponse(modelos, eventos);
    }

    @Transactional
    public RepertorioModelo obterOuCriarModeloEntity(String tenantId, String tipoRaw) {
        String effectiveTenant = (tenantId != null && !tenantId.isBlank()) ? tenantId : "tenant-default";
        String tipo = normalizarTipo(tipoRaw);

        return modeloRepo.findByTenantIdAndTipo(effectiveTenant, tipo).orElseGet(() -> {
            RepertorioModelo m = new RepertorioModelo();
            m.setTenantId(effectiveTenant);
            m.setTipo(tipo);
            m.setNome(nomePadraoModelo(tipo));
            RepertorioModelo saved = modeloRepo.save(m);

            RepertorioModeloBloco bloco1 = new RepertorioModeloBloco();
            bloco1.setModeloId(saved.getId());
            bloco1.setNome("Bloco 1");
            bloco1.setOrdem(0);
            modeloBlocoRepo.save(bloco1);
            return saved;
        });
    }

    @Transactional
    public ModeloResponse obterModelo(String tenantId, String tipoRaw) {
        RepertorioModelo modelo = obterOuCriarModeloEntity(tenantId, tipoRaw);
        List<RepertorioModeloBloco> blocos = modeloBlocoRepo.findByModeloIdOrderByOrdemAsc(modelo.getId());
        List<RepertorioModeloItem> itens = modeloItemRepo.findByModeloIdOrderByOrdemAsc(modelo.getId());

        Map<String, Musica> musicaMap = carregarMusicas(itens.stream().map(RepertorioModeloItem::getMusicaId).toList());

        List<BlocoDto> blocoDtos = blocos.stream()
                .map(b -> new BlocoDto(b.getId(), b.getNome(), b.getOrdem()))
                .toList();

        List<ItemDto> itemDtos = itens.stream()
                .map(it -> toItemDto(it.getId(), it.getBlocoId(), it.getMusicaId(), it.getOrdem(), Boolean.TRUE.equals(it.getIsReserva()), false, musicaMap.get(it.getMusicaId())))
                .toList();

        int duracaoTotal = itemDtos.stream()
                .filter(i -> !i.isReserva())
                .mapToInt(ItemDto::duracaoSegundos)
                .sum();

        return new ModeloResponse(
                modelo.getId(),
                modelo.getTipo(),
                modelo.getNome(),
                modelo.getDescricao(),
                blocoDtos,
                itemDtos,
                duracaoTotal
        );
    }

    @Transactional
    public ModeloResponse salvarModelo(String tenantId, String tipoRaw, SalvarRepertorioRequest req) {
        RepertorioModelo modelo = obterOuCriarModeloEntity(tenantId, tipoRaw);
        validarSemDuplicadas(req.itens());

        modeloItemRepo.deleteByModeloId(modelo.getId());
        modeloBlocoRepo.deleteByModeloId(modelo.getId());
        modeloItemRepo.flush();
        modeloBlocoRepo.flush();

        Map<String, String> tempToRealBlocoId = new HashMap<>();
        List<SalvarBlocoInput> blocosInput = req.blocos() != null ? req.blocos() : List.of();
        for (int i = 0; i < blocosInput.size(); i++) {
            SalvarBlocoInput bi = blocosInput.get(i);
            RepertorioModeloBloco bloco = new RepertorioModeloBloco();
            bloco.setModeloId(modelo.getId());
            bloco.setNome(bi.nome() != null && !bi.nome().isBlank() ? bi.nome().trim() : "Bloco " + (i + 1));
            bloco.setOrdem(i);
            RepertorioModeloBloco savedBloco = modeloBlocoRepo.save(bloco);
            if (bi.tempId() != null) {
                tempToRealBlocoId.put(bi.tempId(), savedBloco.getId());
            }
        }

        List<SalvarItemInput> itensInput = req.itens() != null ? req.itens() : List.of();
        for (int i = 0; i < itensInput.size(); i++) {
            SalvarItemInput ii = itensInput.get(i);
            RepertorioModeloItem item = new RepertorioModeloItem();
            item.setModeloId(modelo.getId());
            item.setBlocoId(ii.blocoRef() != null ? tempToRealBlocoId.get(ii.blocoRef()) : null);
            item.setMusicaId(ii.musicaId());
            item.setOrdem(i);
            item.setIsReserva(ii.isReserva());
            modeloItemRepo.save(item);
        }

        return obterModelo(tenantId, modelo.getTipo());
    }

    @Transactional(readOnly = true)
    public EventoRepertorioResponse obterRepertorioEvento(String eventoId) {
        Evento evento = eventoRepo.findById(eventoId)
                .orElseThrow(() -> new IllegalArgumentException("Evento não encontrado"));

        List<EventoRepertorioBloco> blocos = eventoBlocoRepo.findByEventoIdOrderByOrdemAsc(eventoId);
        List<EventoRepertorioItem> itens = eventoItemRepo.findByEventoIdOrderByOrdemAsc(eventoId);
        Map<String, Musica> musicaMap = carregarMusicas(itens.stream().map(EventoRepertorioItem::getMusicaId).toList());

        List<BlocoDto> blocoDtos = blocos.stream()
                .map(b -> new BlocoDto(b.getId(), b.getNome(), b.getOrdem()))
                .toList();

        List<ItemDto> itemDtos = itens.stream()
                .map(it -> toItemDto(
                        it.getId(),
                        it.getBlocoId(),
                        it.getMusicaId(),
                        it.getOrdem(),
                        Boolean.TRUE.equals(it.getIsReserva()),
                        Boolean.TRUE.equals(it.getIsPedidoCliente()),
                        musicaMap.get(it.getMusicaId())
                ))
                .toList();

        int duracaoTotal = itemDtos.stream()
                .filter(i -> !i.isReserva())
                .mapToInt(ItemDto::duracaoSegundos)
                .sum();

        return new EventoRepertorioResponse(
                evento.getId(),
                evento.getTitulo(),
                evento.getDataEvento() != null ? evento.getDataEvento().toString() : "",
                evento.getTipoRepertorio(),
                evento.getTempoShowMinutos() != null ? evento.getTempoShowMinutos() : 180,
                blocoDtos,
                itemDtos,
                duracaoTotal
        );
    }

    @Transactional
    public EventoRepertorioResponse copiarModeloParaEvento(String tenantId, String eventoId, String tipoRaw) {
        String tipo = normalizarTipo(tipoRaw);
        Evento evento = eventoRepo.findById(eventoId)
                .orElseThrow(() -> new IllegalArgumentException("Evento não encontrado"));
        evento.setTipoRepertorio(tipo);
        eventoRepo.save(evento);

        RepertorioModelo modelo = obterOuCriarModeloEntity(tenantId, tipo);
        List<RepertorioModeloBloco> modeloBlocos = modeloBlocoRepo.findByModeloIdOrderByOrdemAsc(modelo.getId());
        List<RepertorioModeloItem> modeloItens = modeloItemRepo.findByModeloIdOrderByOrdemAsc(modelo.getId());

        eventoItemRepo.deleteByEventoId(eventoId);
        eventoBlocoRepo.deleteByEventoId(eventoId);
        eventoItemRepo.flush();
        eventoBlocoRepo.flush();

        Map<String, String> modeloBlocoToEventoBloco = new HashMap<>();
        for (RepertorioModeloBloco mb : modeloBlocos) {
            EventoRepertorioBloco eb = new EventoRepertorioBloco();
            eb.setEventoId(eventoId);
            eb.setNome(mb.getNome());
            eb.setOrdem(mb.getOrdem());
            EventoRepertorioBloco savedEb = eventoBlocoRepo.save(eb);
            modeloBlocoToEventoBloco.put(mb.getId(), savedEb.getId());
        }

        for (RepertorioModeloItem mi : modeloItens) {
            EventoRepertorioItem ei = new EventoRepertorioItem();
            ei.setEventoId(eventoId);
            ei.setBlocoId(mi.getBlocoId() != null ? modeloBlocoToEventoBloco.get(mi.getBlocoId()) : null);
            ei.setMusicaId(mi.getMusicaId());
            ei.setOrdem(mi.getOrdem());
            ei.setIsReserva(Boolean.TRUE.equals(mi.getIsReserva()));
            ei.setIsPedidoCliente(false);
            eventoItemRepo.save(ei);
        }

        return obterRepertorioEvento(eventoId);
    }

    @Transactional
    public EventoRepertorioResponse salvarRepertorioEvento(String eventoId, SalvarRepertorioRequest req) {
        Evento evento = eventoRepo.findById(eventoId)
                .orElseThrow(() -> new IllegalArgumentException("Evento não encontrado"));
        validarSemDuplicadas(req.itens());

        if (req.tipoRepertorio() != null && !req.tipoRepertorio().isBlank()) {
            evento.setTipoRepertorio(normalizarTipo(req.tipoRepertorio()));
            eventoRepo.save(evento);
        }

        eventoItemRepo.deleteByEventoId(eventoId);
        eventoBlocoRepo.deleteByEventoId(eventoId);
        eventoItemRepo.flush();
        eventoBlocoRepo.flush();

        Map<String, String> tempToRealBlocoId = new HashMap<>();
        List<SalvarBlocoInput> blocosInput = req.blocos() != null ? req.blocos() : List.of();
        for (int i = 0; i < blocosInput.size(); i++) {
            SalvarBlocoInput bi = blocosInput.get(i);
            EventoRepertorioBloco bloco = new EventoRepertorioBloco();
            bloco.setEventoId(eventoId);
            bloco.setNome(bi.nome() != null && !bi.nome().isBlank() ? bi.nome().trim() : "Bloco " + (i + 1));
            bloco.setOrdem(i);
            EventoRepertorioBloco savedBloco = eventoBlocoRepo.save(bloco);
            if (bi.tempId() != null) {
                tempToRealBlocoId.put(bi.tempId(), savedBloco.getId());
            }
        }

        List<SalvarItemInput> itensInput = req.itens() != null ? req.itens() : List.of();
        for (int i = 0; i < itensInput.size(); i++) {
            SalvarItemInput ii = itensInput.get(i);
            EventoRepertorioItem item = new EventoRepertorioItem();
            item.setEventoId(eventoId);
            item.setBlocoId(ii.blocoRef() != null ? tempToRealBlocoId.get(ii.blocoRef()) : null);
            item.setMusicaId(ii.musicaId());
            item.setOrdem(i);
            item.setIsReserva(ii.isReserva());
            item.setIsPedidoCliente(ii.isPedidoCliente());
            eventoItemRepo.save(item);
        }

        return obterRepertorioEvento(eventoId);
    }

    private void validarSemDuplicadas(List<SalvarItemInput> itens) {
        if (itens == null) return;
        Set<String> seen = new HashSet<>();
        for (SalvarItemInput item : itens) {
            if (item.musicaId() == null || !seen.add(item.musicaId())) {
                throw new IllegalArgumentException("Não é permitido repetir a mesma música no mesmo repertório.");
            }
        }
    }

    private Map<String, Musica> carregarMusicas(List<String> ids) {
        if (ids == null || ids.isEmpty()) return Map.of();
        return musicaRepo.findAllById(ids).stream()
                .collect(Collectors.toMap(Musica::getId, m -> m));
    }

    private ItemDto toItemDto(
            String id,
            String blocoId,
            String musicaId,
            int ordem,
            boolean isReserva,
            boolean isPedidoCliente,
            Musica m) {
        return new ItemDto(
                id,
                blocoId,
                musicaId,
                ordem,
                isReserva,
                isPedidoCliente,
                m != null ? m.getTitulo() : "Música removida",
                m != null ? m.getArtista() : "",
                m != null && m.getTom() != null ? m.getTom() : "",
                m != null && m.getDuracao() != null ? m.getDuracao() : "00:00",
                m != null && m.getDuracaoSegundos() != null ? m.getDuracaoSegundos() : 0,
                m != null ? m.getLinkYoutube() : null,
                m != null && m.getStatusPreparo() != null ? m.getStatusPreparo() : "PRONTA",
                m != null && m.getTipos() != null ? m.getTipos() : ""
        );
    }
}
