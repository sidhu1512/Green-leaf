package com.dmsn.repository;

import com.dmsn.model.DamageReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DamageRepository extends JpaRepository<DamageReport, Long> {
}