package com.dmsn.model;

import jakarta.persistence.*;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonIgnore; // Import this
import java.time.LocalDate;
import java.util.List;

@Entity
@Data
public class Batch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String batchName;
    private LocalDate purchaseDate;

    @JsonProperty("isInHouseProduction")
    private boolean isInHouseProduction;

    private Double totalAdditionalExpense;

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    private List<PlantItem> plantItems;

    // --- NEW: OWNER LINK ---
    @ManyToOne
    @JoinColumn(name = "user_id")
    @JsonIgnore // Don't send user details back in the JSON
    private User user;
}