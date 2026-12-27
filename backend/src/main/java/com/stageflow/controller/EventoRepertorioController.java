package com.stageflow.controller;

import com.stageflow.service.RepertorioAbcService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/eventos/{eventoId}/repertorio")
public class EventoRepertorioController {

    private final RepertorioAbcService abcService;

    public EventoRepertorioController(RepertorioAbcService abcService) {
        this.abcService = abcService;
    }

    @GetMapping
    public ResponseEntity<RepertorioAbcService.EventoRepertorioResponse> obter(@PathVariable String eventoId) {
        return ResponseEntity.ok(abcService.obterRepertorioEvento(eventoId));
    }

    @PostMapping("/copiar-modelo/{tipo}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RepertorioAbcService.EventoRepertorioResponse> copiarModelo(
            @PathVariable String eventoId,
            @PathVariable String tipo,
            @RequestHeader(value = "X-Tenant-ID", required = false, defaultValue = "tenant-default") String tenantId) {
        return ResponseEntity.ok(abcService.copiarModeloParaEvento(tenantId, eventoId, tipo));
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RepertorioAbcService.EventoRepertorioResponse> salvar(
            @PathVariable String eventoId,
            @RequestBody RepertorioAbcService.SalvarRepertorioRequest req) {
        return ResponseEntity.ok(abcService.salvarRepertorioEvento(eventoId, req));
    }
}
