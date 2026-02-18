package com.dmsn.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.util.List;

@Data
public class BillRequest {
    @NotBlank(message = "Customer name is required")
    private String customerName;

    @NotBlank(message = "Customer mobile is required")
    private String customerMobile;

    private String miscLabel;

    @Min(value = 0, message = "Misc cost cannot be negative")
    private Double miscCost = 0.0;

    @NotNull(message = "Paid amount is required")
    @Min(value = 0, message = "Paid amount cannot be negative")
    private Double paidAmount = 0.0;

    @NotEmpty(message = "Bill must contain at least one item")
    @Valid // Validates the nested items in the list
    private List<BillItemRequest> items;
}