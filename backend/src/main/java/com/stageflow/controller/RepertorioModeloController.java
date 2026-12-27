package com.stageflow.controller;

import com.stageflow.service.RepertorioAbcService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/repertorios-modelo")
public class RepertorioModeloController {

    private final RepertorioAbcService abcService;

    public RepertorioModeloController(RepertorioAbcService abcService) {
        this.abcService = abcService;
    }

    @GetMapping("/{tipo}")
    public ResponseEntity<RepertorioAbcService.ModeloResponse> obterModelo(
            @PathVariable String tipo,
            @RequestHeader(value = "X-Tenant-ID", required = false, defaultValue = "tenant-default") String tenantId) {
        return ResponseEntity.ok(abcService.obterModelo(tenantId, tipo));
    }

    @PutMapping("/{tipo}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RepertorioAbcService.ModeloResponse> salvarModelo(
            @PathVariable String tipo,
            @RequestBody RepertorioAbcService.SalvarRepertorioRequest req,
            @RequestHeader(value = "X-Tenant-ID", required = false, defaultValue = "tenant-default") String tenantId) {
        return ResponseEntity.ok(abcService.salvarModelo(tenantId, tipo, req));
    }
}
