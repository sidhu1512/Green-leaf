package com.dmsn.controller;

import com.dmsn.dto.BatchRequest;
import com.dmsn.dto.DamageRequest;
import com.dmsn.dto.UpgradeRequest;
import com.dmsn.model.Batch;
import com.dmsn.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    @Autowired private InventoryService inventoryService;

    @GetMapping("/all")
    public ResponseEntity<List<Batch>> getAllInventory() {
        List<Batch> inventory = inventoryService.getAllInventory();
        if(inventory.isEmpty()) return ResponseEntity.noContent().build();
        return ResponseEntity.ok(inventory);
    }

    @PostMapping("/batch")
    public ResponseEntity<Batch> addStockBatch(@Valid @RequestBody BatchRequest request) {
        Batch savedBatch = inventoryService.saveBatchWithLogic(request);
        return ResponseEntity.ok(savedBatch);
    }

    @PostMapping("/damage")
    public ResponseEntity<?> reportDamage(@Valid @RequestBody DamageRequest request) {
        inventoryService.reportDamage(request.getPlantItemId(), request.getQuantity(), request.getReason());
        return ResponseEntity.ok(Map.of("message", "Damage Reported Successfully"));
    }

    @PostMapping("/upgrade")
    public ResponseEntity<?> upgradePlant(@Valid @RequestBody UpgradeRequest request) {
        inventoryService.upgradePlant(request.getSourceItemId(), request.getNewSize(), request.getQuantity(), request.getAddedExpense());
        return ResponseEntity.ok(Map.of("message", "Plant Upgraded Successfully"));
    }
}