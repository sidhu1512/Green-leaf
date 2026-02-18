package com.dmsn.repository;

import com.dmsn.model.PlantItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PlantItemRepository extends JpaRepository<PlantItem, Long> {

    // Custom query to find plants by name (useful for search later)
    List<PlantItem> findByPlantNameContainingIgnoreCase(String plantName);

    // Custom query to find plants by batch ID
    List<PlantItem> findByBatchId(Long batchId);
}