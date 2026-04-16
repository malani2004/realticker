package com.project.realticker.model;



import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Stock {
    private String ticker;
    private String companyName;
    private double currentPrice;
    private double dailyChangePercent;
    private long volume;
    private double marketCap;
    private String sector;
    private List<PricePoint> historicalPrices;
}