package com.dmsn.controller;

import com.dmsn.dto.CartAddRequest;
import com.dmsn.model.Cart;
import com.dmsn.service.CartService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    @Autowired private CartService cartService;

    @GetMapping
    public ResponseEntity<Cart> getCart() {
        return ResponseEntity.ok(cartService.getMyCart());
    }

    @PostMapping("/add")
    public ResponseEntity<?> addToCart(@Valid @RequestBody CartAddRequest request) {
        cartService.addToCart(request.getPlantId(), request.getQuantity(), request.getSellingPrice());
        return ResponseEntity.ok(Map.of("message", "Added to Cart"));
    }

    @DeleteMapping("/remove/{id}")
    public ResponseEntity<?> removeFromCart(@PathVariable Long id) {
        cartService.removeFromCart(id);
        return ResponseEntity.ok(Map.of("message", "Removed from Cart"));
    }
}