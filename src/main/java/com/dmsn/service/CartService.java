package com.dmsn.service;

import com.dmsn.model.*;
import com.dmsn.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    @Autowired private CartRepository cartRepository;
    @Autowired private PlantItemRepository plantItemRepository;
    @Autowired private AuthService authService;

    public Cart getMyCart() {
        User user = authService.getCurrentUser();
        return cartRepository.findByUser(user).orElseGet(() -> {
            Cart newCart = new Cart();
            newCart.setUser(user);
            return cartRepository.save(newCart);
        });
    }

    @Transactional
    public void addToCart(Long plantId, Integer qty, Double sp) {
        Cart cart = getMyCart();
        PlantItem plant = plantItemRepository.findById(plantId)
                .orElseThrow(() -> new RuntimeException("Plant not found"));

        // Check if item exists in cart
        Optional<CartItem> existing = cart.getItems().stream()
                .filter(i -> i.getPlantItem().getId().equals(plantId))
                .findFirst();

        if (existing.isPresent()) {
            existing.get().setQuantity(qty); // Overwrite quantity as per your requirement
            existing.get().setSellingPrice(sp);
        } else {
            CartItem newItem = new CartItem();
            newItem.setCart(cart);
            newItem.setPlantItem(plant);
            newItem.setQuantity(qty);
            newItem.setSellingPrice(sp);
            cart.getItems().add(newItem);
        }
        cartRepository.save(cart);
    }

    @Transactional
    public void removeFromCart(Long cartItemId) {
        Cart cart = getMyCart();
        cart.getItems().removeIf(item -> item.getId().equals(cartItemId));
        cartRepository.save(cart);
    }

    @Transactional
    public void clearCart() {
        Cart cart = getMyCart();
        cart.getItems().clear();
        cartRepository.save(cart);
    }
}