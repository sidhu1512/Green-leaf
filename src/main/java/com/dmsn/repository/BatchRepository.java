package com.dmsn.repository;

import com.dmsn.model.Batch;
import com.dmsn.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    List<Batch> findByUser(User user);
}