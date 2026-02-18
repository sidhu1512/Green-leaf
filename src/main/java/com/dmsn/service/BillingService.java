package com.dmsn.service;

import com.dmsn.dto.*;
import com.dmsn.model.*;
import com.dmsn.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class BillingService {

    @Autowired private BillRepository billRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private PlantItemRepository plantItemRepository;
    @Autowired private AuthService authService;
    @Autowired private CartService cartService;

    @Transactional
    public Bill createBill(BillRequest request) {
        User currentUser = authService.getCurrentUser();
        String inputMobile = request.getCustomerMobile().trim();
        String inputName = request.getCustomerName().trim();

        Optional<Customer> existingOpt = customerRepository.findByMobileAndUser(inputMobile, currentUser);
        Customer customer;

        if (existingOpt.isPresent()) {
            customer = existingOpt.get();
            if (!customer.getName().equalsIgnoreCase(inputName)) {
                throw new RuntimeException("Validation Error: Mobile " + inputMobile + " belongs to '" + customer.getName() + "'.");
            }
        } else {
            customer = new Customer();
            customer.setName(inputName);
            customer.setMobile(inputMobile);
            customer.setUser(currentUser);
            customer = customerRepository.save(customer);
        }

        Bill bill = new Bill();
        bill.setUser(currentUser);
        bill.setBillDate(LocalDateTime.now());
        bill.setCustomer(customer);
        bill.setMiscLabel(request.getMiscLabel());
        bill.setMiscCost(request.getMiscCost() != null ? request.getMiscCost() : 0.0);

        List<BillItem> billItems = new ArrayList<>();
        double itemsTotal = 0.0;

        for (BillItemRequest itemReq : request.getItems()) {
            PlantItem stockItem = plantItemRepository.findById(itemReq.getPlantItemId())
                    .orElseThrow(() -> new RuntimeException("Item not found"));

            if (!stockItem.getBatch().getUser().getId().equals(currentUser.getId())) {
                throw new RuntimeException("Unauthorized Access to Stock Item.");
            }
            if (stockItem.getQuantity() < itemReq.getQuantity()) {
                throw new RuntimeException("Insufficient Stock for: " + stockItem.getPlantName());
            }

            stockItem.setQuantity(stockItem.getQuantity() - itemReq.getQuantity());
            plantItemRepository.save(stockItem);

            BillItem billItem = new BillItem();
            billItem.setPlantItem(stockItem);
            billItem.setPlantName(stockItem.getPlantName());
            billItem.setSize(stockItem.getSize()); // NEW: Save the size to the bill

            String bName = "Unknown";
            try { if(stockItem.getBatch() != null) bName = stockItem.getBatch().getBatchName(); } catch(Exception e) {}

            billItem.setBatchName(bName);
            billItem.setQuantity(itemReq.getQuantity());
            billItem.setCostPrice(stockItem.getEffectiveCostPrice());
            billItem.setSellingPrice(itemReq.getSellingPrice());
            billItem.setBill(bill);

            billItems.add(billItem);
            itemsTotal += (itemReq.getSellingPrice() * itemReq.getQuantity());
        }

        double grandTotal = itemsTotal + bill.getMiscCost();

        // NEW: Mathematical block on overpayment
        if(request.getPaidAmount() > grandTotal) {
            throw new RuntimeException("Paid amount cannot exceed the total bill amount (₹" + grandTotal + ").");
        }

        bill.setTotalAmount(grandTotal);
        bill.setPaidAmount(request.getPaidAmount());
        bill.setDueAmount(grandTotal - request.getPaidAmount());
        bill.setItems(billItems);

        Bill savedBill = billRepository.save(bill);
        cartService.clearCart();

        return savedBill;
    }
}