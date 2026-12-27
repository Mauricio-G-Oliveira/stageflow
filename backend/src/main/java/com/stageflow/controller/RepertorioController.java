package com.stageflow.controller;

import com.stageflow.domain.entity.Musica;
import com.stageflow.service.RepertorioAbcService;
import com.stageflow.service.RepertorioService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/repertorio")
public class RepertorioController {

    private final RepertorioService repertorioService;
    private final RepertorioAbcService repertorioAbcService;

    public RepertorioController(RepertorioService repertorioService, RepertorioAbcService repertorioAbcService) {
        this.repertorioService = repertorioService;
        this.repertorioAbcService = repertorioAbcService;
    }

    @GetMapping("/{id}/uso")
    public ResponseEntity<RepertorioAbcService.UsoMusicaResponse> verificarUso(@PathVariable String id) {
        return ResponseEntity.ok(repertorioAbcService.verificarUsoMusica(id));
    }

    @GetMapping
    public ResponseEntity<List<Musica>> listar(
            @RequestHeader(value = "X-Tenant-ID", required = false, defaultValue = "tenant-default") String tenantId) {
        return ResponseEntity.ok(repertorioService.listarPorTenant(tenantId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Musica> criar(@RequestBody Musica musica) {
        return ResponseEntity.status(HttpStatus.CREATED).body(repertorioService.criar(musica));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Musica> atualizar(@PathVariable String id, @RequestBody Musica musica) {
        return ResponseEntity.ok(repertorioService.atualizar(id, musica));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> excluir(@PathVariable String id) {
        repertorioService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
