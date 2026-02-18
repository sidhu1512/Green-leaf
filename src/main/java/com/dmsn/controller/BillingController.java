package com.dmsn.controller;

import com.dmsn.model.Bill;
import com.dmsn.service.BillingService;
import com.dmsn.dto.BillRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    @Autowired private BillingService billingService;

    @PostMapping("/create")
    public ResponseEntity<?> createBill(@Valid @RequestBody BillRequest request) {
        Bill bill = billingService.createBill(request);
        return ResponseEntity.ok(bill);
    }
}