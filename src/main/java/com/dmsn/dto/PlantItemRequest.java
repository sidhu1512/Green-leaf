package com.dmsn.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class PlantItemRequest {
    @NotBlank(message = "Plant name is required")
    private String plantName;

    private String size;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    @Min(value = 0, message = "Weight cannot be negative")
    private Double weightPerPlant = 0.0;

    @Min(value = 0, message = "Base price cannot be negative")
    private Double basePricePerPlant = 0.0;
}