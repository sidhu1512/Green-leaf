package com.dmsn.service;

import com.dmsn.dto.ReportSummary;
import com.dmsn.model.*;
import com.dmsn.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    @Autowired private BillRepository billRepository;
    @Autowired private BatchRepository batchRepository;
    @Autowired private AuthService authService;

    public ReportSummary generateDashboard(LocalDate start, LocalDate end) {
        User user = authService.getCurrentUser();
        ReportSummary report = new ReportSummary();

        try {
            LocalDateTime startDateTime = (start != null) ? start.atStartOfDay() : LocalDateTime.MIN;
            LocalDateTime endDateTime = (end != null) ? end.atTime(LocalTime.MAX) : LocalDateTime.MAX;

            List<Bill> allBills = billRepository.findByUser(user);
            List<Bill> filteredBills = allBills.stream()
                    .filter(b -> b.getBillDate() != null && !b.getBillDate().isBefore(startDateTime) && !b.getBillDate().isAfter(endDateTime))
                    .sorted(Comparator.comparing(Bill::getBillDate))
                    .collect(Collectors.toList());

            List<Batch> batches = batchRepository.findByUser(user);

            // A. Financials
            double revenue = 0.0;
            double costOfGoods = 0.0;
            for (Bill bill : filteredBills) {
                revenue += bill.getTotalAmount() != null ? bill.getTotalAmount() : 0.0;
                if (bill.getItems() != null) {
                    for (BillItem item : bill.getItems()) {
                        costOfGoods += item.getTotalCost() != null ? item.getTotalCost() : 0.0;
                    }
                }
            }
            report.setTotalRevenue(revenue);
            report.setTotalProfit(revenue - costOfGoods);

            // B. Stock Value
            double stockValue = 0.0;
            Map<String, Integer> stockDist = new HashMap<>();
            for (Batch batch : batches) {
                if(batch.getPlantItems() == null) continue;
                for (PlantItem item : batch.getPlantItems()) {
                    if (item.getQuantity() != null && item.getQuantity() > 0) {
                        double effPrice = item.getEffectiveCostPrice() != null ? item.getEffectiveCostPrice() : 0.0;
                        stockValue += (effPrice * item.getQuantity());
                        String pName = item.getPlantName() != null ? item.getPlantName() : "Unknown";
                        stockDist.put(pName, stockDist.getOrDefault(pName, 0) + item.getQuantity());
                    }
                }
            }
            report.setTotalStockValue(stockValue);
            report.setStockDistribution(stockDist);

            // C. Trends
            Map<String, Double> revTrend = new LinkedHashMap<>();
            Map<String, Double> profTrend = new LinkedHashMap<>();
            DateTimeFormatter fmt = (start != null && end != null && start.plusMonths(2).isBefore(end)) || start == null
                    ? DateTimeFormatter.ofPattern("MMM yyyy") : DateTimeFormatter.ofPattern("dd MMM");

            for (Bill bill : filteredBills) {
                if (bill.getBillDate() == null) continue;
                String key = bill.getBillDate().format(fmt);
                double billCost = 0.0;
                if (bill.getItems() != null) {
                    billCost = bill.getItems().stream().mapToDouble(i -> i.getTotalCost() != null ? i.getTotalCost() : 0.0).sum();
                }
                double billTotal = bill.getTotalAmount() != null ? bill.getTotalAmount() : 0.0;
                double billProfit = billTotal - billCost;

                revTrend.put(key, revTrend.getOrDefault(key, 0.0) + billTotal);
                profTrend.put(key, profTrend.getOrDefault(key, 0.0) + billProfit);
            }
            report.setSalesTrend(revTrend);
            report.setProfitTrend(profTrend);

            // D. Top Products
            Map<String, ReportSummary.TopProduct> productStats = new HashMap<>();

            for (Bill bill : filteredBills) {
                if (bill.getItems() == null) continue;
                for (BillItem item : bill.getItems()) {
                    String name = item.getPlantName() != null ? item.getPlantName() : "Unknown Asset";

                    String size = "Standard";
                    if (item.getSize() != null && !item.getSize().isEmpty()) {
                        size = item.getSize();
                    } else if (item.getPlantItem() != null && item.getPlantItem().getSize() != null) {
                        size = item.getPlantItem().getSize();
                    }

                    productStats.putIfAbsent(name, new ReportSummary.TopProduct(name, 0L, 0.0, 0.0));
                    ReportSummary.TopProduct p = productStats.get(name);

                    long qty = item.getQuantity() != null ? item.getQuantity() : 0L;
                    double itemRev = item.getTotalRevenue() != null ? item.getTotalRevenue() : 0.0;
                    double itemProf = item.getProfit() != null ? item.getProfit() : 0.0;

                    p.setQuantitySold(p.getQuantitySold() + qty);
                    p.setRevenue(p.getRevenue() + itemRev);
                    p.setProfit(p.getProfit() + itemProf);

                    final String finalSize = size;
                    if (p.getVariants() == null) p.setVariants(new ArrayList<>());

                    ReportSummary.VariantStat variant = p.getVariants().stream()
                            .filter(v -> v.getSize() != null && v.getSize().equals(finalSize))
                            .findFirst().orElse(null);

                    if (variant == null) {
                        variant = new ReportSummary.VariantStat(finalSize, 0L, 0.0, 0.0);
                        p.getVariants().add(variant);
                    }

                    variant.setQuantity(variant.getQuantity() + qty);
                    variant.setRevenue(variant.getRevenue() + itemRev);
                    variant.setProfit(variant.getProfit() + itemProf);
                }
            }

            report.setTopProfitablePlants(
                    productStats.values().stream()
                            .sorted((a, b) -> Double.compare(b.getProfit(), a.getProfit()))
                            .limit(5).collect(Collectors.toList())
            );

            // E. Customers
            Map<Long, ReportSummary.TopCustomer> custStats = new HashMap<>();
            for(Bill bill : filteredBills) {
                if(bill.getCustomer() == null || bill.getCustomer().getId() == null) continue;
                Long cid = bill.getCustomer().getId();

                double billCost = 0.0;
                if (bill.getItems() != null) {
                    billCost = bill.getItems().stream().mapToDouble(i -> i.getTotalCost() != null ? i.getTotalCost() : 0.0).sum();
                }
                double billTotal = bill.getTotalAmount() != null ? bill.getTotalAmount() : 0.0;
                double billProfit = billTotal - billCost;

                custStats.putIfAbsent(cid, new ReportSummary.TopCustomer(
                        bill.getCustomer().getName() != null ? bill.getCustomer().getName() : "Unknown",
                        bill.getCustomer().getMobile() != null ? bill.getCustomer().getMobile() : "N/A", 0.0, 0.0, 0
                ));

                ReportSummary.TopCustomer c = custStats.get(cid);
                c.setTotalSpent(c.getTotalSpent() + billTotal);
                c.setTotalProfit(c.getTotalProfit() + billProfit);
                c.setBillCount(c.getBillCount() + 1);
            }

            report.setTopCustomers(
                    custStats.values().stream()
                            .sorted((a, b) -> Double.compare(b.getTotalSpent(), a.getTotalSpent()))
                            .limit(5).collect(Collectors.toList())
            );
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to generate analytics: " + e.getMessage());
        }

        return report;
    }
}