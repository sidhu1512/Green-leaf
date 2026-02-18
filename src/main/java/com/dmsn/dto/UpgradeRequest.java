package com.dmsn.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpgradeRequest {
    @NotNull(message = "Source item ID is required")
    private Long sourceItemId;

    @NotBlank(message = "New size is required")
    private String newSize;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    @Min(value = 0, message = "Expense cannot be negative")
    private Double addedExpense = 0.0;
}