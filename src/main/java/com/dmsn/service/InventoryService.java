package com.dmsn.service;

import com.dmsn.model.*;
import com.dmsn.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class InventoryService {

    @Autowired private BatchRepository batchRepository;
    @Autowired private DamageRepository damageRepository;
    @Autowired private PlantItemRepository plantItemRepository;
    @Autowired private AuthService authService; // Inject Auth

    public List<Batch> getAllInventory() {
        // ONLY fetch batches belonging to current user
        return batchRepository.findByUser(authService.getCurrentUser());
    }

    @Transactional
    public Batch saveBatchWithLogic(com.dmsn.dto.BatchRequest request) {
        User currentUser = authService.getCurrentUser();

        // 1. Map DTO to Entity (Prevents Mass Assignment)
        Batch batch = new Batch();
        batch.setBatchName(request.getBatchName());
        batch.setPurchaseDate(request.getPurchaseDate());
        batch.setInHouseProduction(request.isInHouseProduction());
        batch.setTotalAdditionalExpense(request.getTotalAdditionalExpense() != null ? request.getTotalAdditionalExpense() : 0.0);
        batch.setUser(currentUser);

        // 2. Calculate Cost Per Unit Weight
        double totalExpense = batch.getTotalAdditionalExpense();
        double totalBatchWeight = request.getPlantItems().stream()
                .mapToDouble(i -> (i.getWeightPerPlant() != null ? i.getWeightPerPlant() : 0.0) * i.getQuantity())
                .sum();
        double costPerUnitWeight = (totalBatchWeight > 0) ? (totalExpense / totalBatchWeight) : 0.0;

        // 3. Process Items
        List<PlantItem> items = new java.util.ArrayList<>();
        for (com.dmsn.dto.PlantItemRequest dto : request.getPlantItems()) {
            PlantItem item = new PlantItem();
            item.setPlantName(dto.getPlantName().trim().toLowerCase());
            item.setSize(dto.getSize());
            item.setQuantity(dto.getQuantity());

            double weight = (dto.getWeightPerPlant() != null) ? dto.getWeightPerPlant() : 0.0;
            double basePrice = (dto.getBasePricePerPlant() != null) ? dto.getBasePricePerPlant() : 0.0;

            item.setWeightPerPlant(weight);
            item.setBasePricePerPlant(basePrice);
            item.setEffectiveCostPrice(basePrice + (weight * costPerUnitWeight));
            item.setBatch(batch);

            items.add(item);
        }

        batch.setPlantItems(items);
        return batchRepository.save(batch);
    }

    @Transactional
    public void reportDamage(Long plantItemId, Integer qty, String reason) {
        User currentUser = authService.getCurrentUser();
        PlantItem item = plantItemRepository.findById(plantItemId)
                .orElseThrow(() -> new RuntimeException("Plant not found"));

        // SECURITY CHECK: Does this plant belong to the user?
        if (!item.getBatch().getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized: You do not own this stock.");
        }

        if (item.getQuantity() < qty) throw new RuntimeException("Insufficient stock");

        DamageReport report = new DamageReport();
        report.setDate(java.time.LocalDate.now());
        report.setReason(reason);
        report.setQuantityDamaged(qty);
        report.setPlantItem(item);

        // Calculate financial loss
        double loss = qty * (item.getEffectiveCostPrice() != null ? item.getEffectiveCostPrice() : 0.0);
        report.setLossAmount(loss);

        item.setQuantity(item.getQuantity() - qty);

        plantItemRepository.save(item);
        damageRepository.save(report);
    }

    @Transactional
    public void upgradePlant(Long sourceItemId, String newSize, Integer qty, Double addedExpense) {
        User currentUser = authService.getCurrentUser();
        PlantItem sourceItem = plantItemRepository.findById(sourceItemId)
                .orElseThrow(() -> new RuntimeException("Source plant not found"));

        // SECURITY CHECK
        if (!sourceItem.getBatch().getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        if (sourceItem.getQuantity() < qty) throw new RuntimeException("Insufficient stock");

        // 1. Reduce Source
        sourceItem.setQuantity(sourceItem.getQuantity() - qty);
        plantItemRepository.save(sourceItem);

        // 2. Calculate New Value
        double oldValue = sourceItem.getEffectiveCostPrice() * qty;
        double totalNewValue = oldValue + (addedExpense != null ? addedExpense : 0.0);
        double newCostPrice = totalNewValue / qty;

        // 3. Find or Create Target
        List<PlantItem> existingItems = plantItemRepository.findByBatchId(sourceItem.getBatch().getId());

        // FIX: Ensure name comparison handles the lowercase logic here too
        String targetName = sourceItem.getPlantName().toLowerCase();

        PlantItem targetItem = existingItems.stream()
                .filter(p -> p.getPlantName().equalsIgnoreCase(targetName) && p.getSize().equalsIgnoreCase(newSize))
                .findFirst().orElse(null);

        if (targetItem != null) {
            // MERGE
            double currentTotalValue = targetItem.getEffectiveCostPrice() * targetItem.getQuantity();
            double combinedValue = currentTotalValue + totalNewValue;
            int combinedQty = targetItem.getQuantity() + qty;

            targetItem.setQuantity(combinedQty);
            targetItem.setEffectiveCostPrice(combinedValue / combinedQty);
            plantItemRepository.save(targetItem);
        } else {
            // CREATE
            PlantItem newItem = new PlantItem();
            newItem.setBatch(sourceItem.getBatch());
            newItem.setPlantName(targetName); // Use the lowercase name
            newItem.setSize(newSize);
            newItem.setQuantity(qty);
            newItem.setBasePricePerPlant(sourceItem.getBasePricePerPlant());
            newItem.setWeightPerPlant(sourceItem.getWeightPerPlant());
            newItem.setEffectiveCostPrice(newCostPrice);

            plantItemRepository.save(newItem);
        }
    }
}