package com.dmsn.model;

import jakarta.persistence.*;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty; // Import this
import java.util.HashMap; // Import this
import java.util.Map;     // Import this

@Entity
@Data
public class PlantItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String plantName;
    private String size;
    private Integer quantity;
    private Double weightPerPlant;
    private Double basePricePerPlant;
    private Double effectiveCostPrice;

    @ManyToOne
    @JoinColumn(name = "batch_id")
    @JsonIgnore // KEEP THIS: This stops the server from crashing (Infinite Loop)
    private Batch batch;

    /**
     * SAFE FIX:
     * We create a custom "getter" that looks like the 'batch' field to the frontend,
     * but it only returns the Name and ID. It does NOT return the full Batch object,
     * so it cannot cause an infinite loop.
     */
    @JsonProperty("batch")
    public Map<String, Object> getBatchInfo() {
        if (batch == null) return null;

        Map<String, Object> info = new HashMap<>();
        info.put("id", batch.getId());
        info.put("batchName", batch.getBatchName());
        // We do NOT add 'plantItems' here, ensuring the loop stops.

        return info;
    }
}