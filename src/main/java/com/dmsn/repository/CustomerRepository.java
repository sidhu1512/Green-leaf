package com.dmsn.repository;

import com.dmsn.model.Customer;
import com.dmsn.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    List<Customer> findByUser(User user);
    Optional<Customer> findByMobileAndUser(String mobile, User user);
}