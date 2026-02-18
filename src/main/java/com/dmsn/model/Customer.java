package com.dmsn.model;

import jakarta.persistence.*;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Data
public class Customer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String mobile;

    // --- NEW: OWNER LINK ---
    // Removed @Column(unique=true) from mobile because User A and User B
    // can both have a customer with the same phone number separately.

    @ManyToOne
    @JoinColumn(name = "user_id")
    @JsonIgnore
    private User user;
}