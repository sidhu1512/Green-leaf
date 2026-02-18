package com.dmsn.repository;

import com.dmsn.model.Bill;
import com.dmsn.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BillRepository extends JpaRepository<Bill, Long> {
    List<Bill> findByUser(User user);
}