package com.stageflow.controller;

import com.stageflow.domain.entity.Musico;
import com.stageflow.service.MusicoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/musicos")
public class MusicoController {

    private final MusicoService musicoService;

    public MusicoController(MusicoService musicoService) {
        this.musicoService = musicoService;
    }

    @GetMapping
    public ResponseEntity<List<Musico>> listar(
            @RequestHeader(value = "X-Tenant-ID", required = false, defaultValue = "tenant-default") String tenantId) {
        return ResponseEntity.ok(musicoService.listarPorTenant(tenantId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Musico> criar(@RequestBody Musico musico) {
        return ResponseEntity.status(HttpStatus.CREATED).body(musicoService.criar(musico));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Musico> atualizar(@PathVariable String id, @RequestBody Musico musico) {
        return ResponseEntity.ok(musicoService.atualizar(id, musico));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> excluir(@PathVariable String id) {
        musicoService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
