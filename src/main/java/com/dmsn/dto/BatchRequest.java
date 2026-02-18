package com.dmsn.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDate;
import java.util.List;

@Data
public class BatchRequest {
    @NotBlank(message = "Batch name is required")
    private String batchName;

    @NotNull(message = "Purchase date is required")
    private LocalDate purchaseDate;

    @JsonProperty("isInHouseProduction")
    private boolean inHouseProduction;

    @Min(value = 0, message = "Expense cannot be negative")
    private Double totalAdditionalExpense = 0.0;

    @NotEmpty(message = "Batch must contain at least one plant item")
    @Valid
    private List<PlantItemRequest> plantItems;
}