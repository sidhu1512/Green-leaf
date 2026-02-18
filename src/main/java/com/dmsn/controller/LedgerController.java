package com.dmsn.controller;

import com.dmsn.dto.PaymentRequest;
import com.dmsn.service.LedgerService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/ledger")
public class LedgerController {

    @Autowired private LedgerService ledgerService;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Double>> getStats() { return ResponseEntity.ok(ledgerService.getStats()); }

    @GetMapping("/debtors")
    public ResponseEntity<?> getDebtors() { return ResponseEntity.ok(ledgerService.getDebtors()); }

    @GetMapping("/sales")
    public ResponseEntity<?> getSalesHistory() { return ResponseEntity.ok(ledgerService.getSalesHistory()); }

    @GetMapping("/customer/{id}")
    public ResponseEntity<?> getCustomerHistory(@PathVariable Long id) { return ResponseEntity.ok(ledgerService.getCustomerDetails(id)); }

    @PostMapping("/pay")
    public ResponseEntity<?> recordPayment(@Valid @RequestBody PaymentRequest request) {
        // strictly passing Bill ID to lock the payment to a specific invoice
        ledgerService.recordPayment(request.getBillId(), request.getAmount());
        return ResponseEntity.ok(Map.of("message", "Payment Recorded Successfully"));
    }

    @GetMapping("/bill/{id}")
    public ResponseEntity<?> getBillDetails(@PathVariable Long id) {
        return ResponseEntity.ok(ledgerService.getBillDetails(id));
    }

    @GetMapping("/customers")
    public ResponseEntity<?> getAllCustomers() { return ResponseEntity.ok(ledgerService.getMyCustomers()); }
}