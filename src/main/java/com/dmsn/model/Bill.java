package com.dmsn.model;

import jakarta.persistence.*;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Data
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime billDate;

    private Double totalAmount; // (Items Total + Misc)
    private Double paidAmount;  // What customer actually paid
    private Double dueAmount;   // Calculated (Total - Paid)

    private String miscLabel;   // e.g., "Labor Charges"
    private Double miscCost;    // e.g., 500.00

    @ManyToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL)
    private List<BillItem> items;

    // --- OWNER LINK (Security) ---
    @ManyToOne
    @JoinColumn(name = "user_id")
    @JsonIgnore
    private User user;
}