package com.dmsn.dto;

import lombok.Data;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
public class ReportSummary {
    private Double totalRevenue;
    private Double totalProfit;
    private Double totalStockValue;
    private Double totalLoss;

    private Map<String, Double> salesTrend;
    private Map<String, Double> profitTrend;

    private List<TopProduct> topSellingPlants;
    private List<TopProduct> topProfitablePlants;
    private List<TopCustomer> topCustomers;
    private Map<String, Integer> stockDistribution;

    @Data
    public static class TopProduct {
        private String name;
        private Long quantitySold;
        private Double revenue;
        private Double profit;
        private List<VariantStat> variants = new ArrayList<>(); // NEW: Size Breakdown

        public TopProduct(String name, Long qty, Double rev, Double prof) {
            this.name = name;
            this.quantitySold = qty;
            this.revenue = rev;
            this.profit = prof;
        }
    }

    @Data
    public static class VariantStat {
        private String size;
        private Long quantity;
        private Double revenue;
        private Double profit;

        public VariantStat(String size, Long qty, Double rev, Double prof) {
            this.size = size;
            this.quantity = qty;
            this.revenue = rev;
            this.profit = prof;
        }
    }

    @Data
    public static class TopCustomer {
        private String name;
        private String mobile;
        private Double totalSpent;
        private Double totalProfit;
        private Integer billCount;

        public TopCustomer(String name, String mobile, Double spent, Double profit, Integer count) {
            this.name = name;
            this.mobile = mobile;
            this.totalSpent = spent;
            this.totalProfit = profit;
            this.billCount = count;
        }
    }
}