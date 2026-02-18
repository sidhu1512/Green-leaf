package com.dmsn.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Entity
@Data
public class DamageReport {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDate date;
    private Integer quantityDamaged;
    private String reason; // e.g., "Broken Pot", "Insects"

    // We save the financial loss at the moment of damage
    private Double lossAmount; // (Quantity * EffectiveCostPrice)

    // Link to the specific plant batch item that was damaged
    @ManyToOne
    @JoinColumn(name = "plant_item_id")
    private PlantItem plantItem;
}