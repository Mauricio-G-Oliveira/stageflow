package com.stageflow.service;

import com.stageflow.controller.EventoRepertorioController;
import com.stageflow.controller.RepertorioModeloController;
import com.stageflow.domain.entity.*;
import com.stageflow.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.prepost.PreAuthorize;

import java.lang.reflect.Method;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RepertorioAbcServiceTest {

    @Test
    void devePermitirMultiplasEtiquetasABCNaMusica() {
        Musica m = new Musica();
        m.setTitulo("Sweet Child O' Mine");
        m.setArtista("Guns N' Roses");
        m.setTipos("A,B,C");
        m.setDuracaoSegundos(355);
        m.setStatusPreparo("PRONTA");

        assertTrue(m.getTipos().contains("A"));
        assertTrue(m.getTipos().contains("B"));
        assertTrue(m.getTipos().contains("C"));
        assertEquals(355, m.getDuracaoSegundos());
    }

    @Test
    void deveProibirMusicaDuplicadaNoMesmoModelo() {
        RepertorioModeloRepository modeloRepo = mock(RepertorioModeloRepository.class);
        RepertorioModeloBlocoRepository modeloBlocoRepo = mock(RepertorioModeloBlocoRepository.class);
        RepertorioModeloItemRepository modeloItemRepo = mock(RepertorioModeloItemRepository.class);
        EventoRepertorioBlocoRepository eventoBlocoRepo = mock(EventoRepertorioBlocoRepository.class);
        EventoRepertorioItemRepository eventoItemRepo = mock(EventoRepertorioItemRepository.class);
        MusicaRepository musicaRepo = mock(MusicaRepository.class);
        EventoRepository eventoRepo = mock(EventoRepository.class);

        RepertorioModelo modelo = new RepertorioModelo();
        modelo.setId("mod-a");
        modelo.setTipo("A");
        modelo.setNome("Modelo A");
        when(modeloRepo.findByTenantIdAndTipo("tenant-default", "A")).thenReturn(Optional.of(modelo));

        RepertorioAbcService service = new RepertorioAbcService(
                modeloRepo, modeloBlocoRepo, modeloItemRepo,
                eventoBlocoRepo, eventoItemRepo, musicaRepo, eventoRepo
        );

        RepertorioAbcService.SalvarRepertorioRequest req = new RepertorioAbcService.SalvarRepertorioRequest(
                "A",
                List.of(new RepertorioAbcService.SalvarBlocoInput("b1", "Bloco 1", 0)),
                List.of(
                        new RepertorioAbcService.SalvarItemInput("b1", "mus-1", 0, false, false),
                        new RepertorioAbcService.SalvarItemInput("b1", "mus-1", 1, false, false)
                )
        );

        assertThrows(IllegalArgumentException.class, () -> service.salvarModelo("tenant-default", "A", req));
        verify(modeloItemRepo, never()).save(any());
    }

    @Test
    void deveCopiarModeloParaEventoSemAlterarModeloOriginal() {
        RepertorioModeloRepository modeloRepo = mock(RepertorioModeloRepository.class);
        RepertorioModeloBlocoRepository modeloBlocoRepo = mock(RepertorioModeloBlocoRepository.class);
        RepertorioModeloItemRepository modeloItemRepo = mock(RepertorioModeloItemRepository.class);
        EventoRepertorioBlocoRepository eventoBlocoRepo = mock(EventoRepertorioBlocoRepository.class);
        EventoRepertorioItemRepository eventoItemRepo = mock(EventoRepertorioItemRepository.class);
        MusicaRepository musicaRepo = mock(MusicaRepository.class);
        EventoRepository eventoRepo = mock(EventoRepository.class);

        Evento evento = new Evento();
        evento.setId("evt-1");
        evento.setTitulo("Show Pub");
        evento.setTempoShowMinutos(120);
        when(eventoRepo.findById("evt-1")).thenReturn(Optional.of(evento));
        when(eventoRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        RepertorioModelo modelo = new RepertorioModelo();
        modelo.setId("mod-a");
        modelo.setTipo("A");
        when(modeloRepo.findByTenantIdAndTipo("tenant-default", "A")).thenReturn(Optional.of(modelo));

        RepertorioModeloBloco mb = new RepertorioModeloBloco();
        mb.setId("mb-1");
        mb.setModeloId("mod-a");
        mb.setNome("Bloco 1");
        mb.setOrdem(0);
        when(modeloBlocoRepo.findByModeloIdOrderByOrdemAsc("mod-a")).thenReturn(List.of(mb));

        RepertorioModeloItem mi = new RepertorioModeloItem();
        mi.setId("mi-1");
        mi.setModeloId("mod-a");
        mi.setBlocoId("mb-1");
        mi.setMusicaId("mus-1");
        mi.setOrdem(0);
        mi.setIsReserva(false);
        when(modeloItemRepo.findByModeloIdOrderByOrdemAsc("mod-a")).thenReturn(List.of(mi));

        when(eventoBlocoRepo.save(any())).thenAnswer(inv -> {
            EventoRepertorioBloco eb = inv.getArgument(0);
            eb.setId("eb-1");
            return eb;
        });

        RepertorioAbcService service = new RepertorioAbcService(
                modeloRepo, modeloBlocoRepo, modeloItemRepo,
                eventoBlocoRepo, eventoItemRepo, musicaRepo, eventoRepo
        );

        service.copiarModeloParaEvento("tenant-default", "evt-1", "A");

        verify(eventoBlocoRepo, times(1)).save(any());
        verify(eventoItemRepo, times(1)).save(any());
        verify(modeloItemRepo, never()).deleteByModeloId(any());
        verify(modeloItemRepo, never()).save(any());
    }

    @Test
    void deveRestringirEdicaoDeModelosERepertorioEventoApenasAdmin() throws NoSuchMethodException {
        Method salvarModelo = RepertorioModeloController.class.getMethod(
                "salvarModelo", String.class, RepertorioAbcService.SalvarRepertorioRequest.class, String.class);
        Method copiarModelo = EventoRepertorioController.class.getMethod(
                "copiarModelo", String.class, String.class, String.class);
        Method salvarEvento = EventoRepertorioController.class.getMethod(
                "salvar", String.class, RepertorioAbcService.SalvarRepertorioRequest.class);

        assertEquals("hasRole('ADMIN')", salvarModelo.getAnnotation(PreAuthorize.class).value());
        assertEquals("hasRole('ADMIN')", copiarModelo.getAnnotation(PreAuthorize.class).value());
        assertEquals("hasRole('ADMIN')", salvarEvento.getAnnotation(PreAuthorize.class).value());
    }
}
