package com.dmsn.model;

import jakarta.persistence.*;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Data
public class BillItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String plantName;
    private String batchName;
    private String size; // NEW: Saves the size dynamically
    private Integer quantity;

    private Double costPrice;
    private Double sellingPrice;

    @ManyToOne
    @JoinColumn(name = "bill_id")
    @JsonIgnore
    private Bill bill;

    @ManyToOne
    @JoinColumn(name = "plant_item_id")
    private PlantItem plantItem;

    public Double getTotalRevenue() { return (sellingPrice != null ? sellingPrice : 0.0) * (quantity != null ? quantity : 0); }
    public Double getTotalCost() { return (costPrice != null ? costPrice : 0.0) * (quantity != null ? quantity : 0); }
    public Double getProfit() { return getTotalRevenue() - getTotalCost(); }
}