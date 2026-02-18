package com.dmsn.service;

import com.dmsn.model.*;
import com.dmsn.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class LedgerService {

    @Autowired private BillRepository billRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private AuthService authService;

    private List<Bill> getMyBills() {
        return billRepository.findByUser(authService.getCurrentUser());
    }

    public List<Customer> getMyCustomers() {
        return customerRepository.findByUser(authService.getCurrentUser());
    }

    public Map<String, Double> getStats() {
        List<Bill> allBills = getMyBills();
        double totalRevenue = allBills.stream().mapToDouble(b -> b.getPaidAmount() != null ? b.getPaidAmount() : 0.0).sum();
        double totalPending = allBills.stream().mapToDouble(b -> b.getDueAmount() != null ? b.getDueAmount() : 0.0).sum();

        Map<String, Double> stats = new HashMap<>();
        stats.put("revenue", totalRevenue);
        stats.put("pending", totalPending);
        return stats;
    }

    public List<Map<String, Object>> getDebtors() {
        List<Bill> unpaidBills = getMyBills().stream()
                .filter(b -> b.getDueAmount() != null && b.getDueAmount() > 0)
                .collect(Collectors.toList());

        Map<Long, Map<String, Object>> debtorMap = new HashMap<>();

        for (Bill bill : unpaidBills) {
            Customer c = bill.getCustomer();
            if (c == null) continue;

            debtorMap.putIfAbsent(c.getId(), new HashMap<String, Object>() {{
                put("customerId", c.getId());
                put("name", c.getName());
                put("mobile", c.getMobile());
                put("totalDue", 0.0);
                put("billCount", 0);
            }});

            Map<String, Object> entry = debtorMap.get(c.getId());
            entry.put("totalDue", (Double) entry.get("totalDue") + bill.getDueAmount());
            entry.put("billCount", (Integer) entry.get("billCount") + 1);
        }
        return new ArrayList<>(debtorMap.values());
    }

    public List<Bill> getSalesHistory() {
        List<Bill> bills = getMyBills();
        bills.sort((a, b) -> b.getBillDate().compareTo(a.getBillDate()));
        return bills;
    }

    public Map<String, Object> getCustomerDetails(Long customerId) {
        User currentUser = authService.getCurrentUser();
        Customer c = customerRepository.findById(customerId).orElseThrow();

        if (!c.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized Access to Customer");
        }

        List<Bill> bills = billRepository.findByUser(currentUser).stream()
                .filter(b -> b.getCustomer().getId().equals(customerId))
                .sorted((a, b) -> b.getBillDate().compareTo(a.getBillDate()))
                .collect(Collectors.toList());

        double totalDue = bills.stream().mapToDouble(b -> b.getDueAmount() != null ? b.getDueAmount() : 0.0).sum();

        Map<String, Object> response = new HashMap<>();
        response.put("customer", c);
        response.put("bills", bills);
        response.put("totalDue", totalDue);
        return response;
    }

    @Transactional
    public void recordPayment(Long billId, Double amount) {
        if (amount == null || amount <= 0) throw new RuntimeException("Amount must be positive");

        User currentUser = authService.getCurrentUser();

        // Exact targeting of the specific bill avoiding chronological payment leak
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if (!bill.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized Access");
        }

        double currentDue = bill.getDueAmount() != null ? bill.getDueAmount() : 0.0;
        double currentPaid = bill.getPaidAmount() != null ? bill.getPaidAmount() : 0.0;

        // Precise math rounding to avoid float double errors triggering false overpayment locks
        double roundedDue = Math.round(currentDue * 100.0) / 100.0;
        double roundedAmount = Math.round(amount * 100.0) / 100.0;

        if (roundedAmount > roundedDue) {
            throw new RuntimeException("Payment exceeds the total due amount for this specific invoice (₹" + roundedDue + ")");
        }

        bill.setPaidAmount(currentPaid + amount);
        bill.setDueAmount(currentDue - amount);

        billRepository.save(bill);
    }

    public Bill getBillDetails(Long billId) {
        User currentUser = authService.getCurrentUser();
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        if (!bill.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Unauthorized Access to Bill");
        }
        return bill;
    }
}