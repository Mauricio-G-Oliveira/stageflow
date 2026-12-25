package com.stageflow.controller;

import com.stageflow.domain.entity.EquipamentoBanda;
import com.stageflow.repository.EquipamentoBandaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/equipamentos")
public class EquipamentoBandaController {

    private final EquipamentoBandaRepository repository;

    public EquipamentoBandaController(EquipamentoBandaRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<EquipamentoBanda>> listar(
            @RequestHeader(value = "X-Tenant-ID", required = false, defaultValue = "tenant-default") String tenantId) {
        return ResponseEntity.ok(repository.findByTenantIdOrderByDataCompraDesc(tenantId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EquipamentoBanda> criar(@RequestBody EquipamentoBanda equipamento) {
        if (equipamento.getTenantId() == null) {
            equipamento.setTenantId("tenant-default");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(equipamento));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EquipamentoBanda> atualizar(@PathVariable String id, @RequestBody EquipamentoBanda updated) {
        EquipamentoBanda existing = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Equipamento não encontrado"));
        existing.setNome(updated.getNome());
        existing.setCategoria(updated.getCategoria());
        existing.setMarcaModelo(updated.getMarcaModelo());
        existing.setQuantidade(updated.getQuantidade());
        existing.setValorPago(updated.getValorPago());
        existing.setDataCompra(updated.getDataCompra());
        existing.setFormaPagamento(updated.getFormaPagamento());
        existing.setQuemPagou(updated.getQuemPagou());
        existing.setObservacoes(updated.getObservacoes());
        return ResponseEntity.ok(repository.save(existing));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> excluir(@PathVariable String id) {
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
