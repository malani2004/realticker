package com.project.realticker.service;



import com.project.realticker.model.PricePoint;
import com.project.realticker.model.Stock;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Service
public class MockStockDataService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    /**
     * Returns mock Top 10 stocks with realistic data.
     */
    public List<Stock> getTop10Stocks() {
        List<Stock> stocks = new ArrayList<>();

        stocks.add(buildStock("AAPL", "Apple Inc.", 189.30, 1.25, 78_000_000L, 2_950_000_000_000.0, "Technology", 172.0, 0.018));
        stocks.add(buildStock("MSFT", "Microsoft Corporation", 415.20, 0.85, 45_000_000L, 3_080_000_000_000.0, "Technology", 380.0, 0.015));
        stocks.add(buildStock("NVDA", "NVIDIA Corporation", 875.40, 2.10, 62_000_000L, 2_150_000_000_000.0, "Semiconductors", 620.0, 0.032));
        stocks.add(buildStock("GOOGL", "Alphabet Inc.", 165.80, 0.55, 28_000_000L, 2_040_000_000_000.0, "Technology", 148.0, 0.012));
        stocks.add(buildStock("AMZN", "Amazon.com Inc.", 182.50, 1.40, 38_000_000L, 1_900_000_000_000.0, "E-Commerce", 162.0, 0.022));
        stocks.add(buildStock("META", "Meta Platforms Inc.", 510.60, 1.85, 22_000_000L, 1_320_000_000_000.0, "Social Media", 430.0, 0.028));
        stocks.add(buildStock("TSLA", "Tesla Inc.", 248.90, -0.90, 95_000_000L, 792_000_000_000.0, "Automotive/EV", 220.0, 0.045));
        stocks.add(buildStock("BRK.B", "Berkshire Hathaway", 378.20, 0.30, 5_500_000L, 820_000_000_000.0, "Financials", 352.0, 0.008));
        stocks.add(buildStock("JPM", "JPMorgan Chase & Co.", 196.40, 0.65, 14_000_000L, 565_000_000_000.0, "Banking", 175.0, 0.014));
        stocks.add(buildStock("V", "Visa Inc.", 275.80, 0.45, 9_000_000L, 560_000_000_000.0, "Payments", 255.0, 0.010));

        return stocks;
    }

    /**
     * Returns historical data for a specific ticker.
     */
    public List<PricePoint> getHistoricalData(String ticker) {
        Stock stock = getTop10Stocks().stream()
                .filter(s -> s.getTicker().equalsIgnoreCase(ticker))
                .findFirst()
                .orElse(null);

        if (stock == null) return List.of();
        return stock.getHistoricalPrices();
    }

    /**
     * Builds a Stock with generated 6-month daily historical prices.
     */
    private Stock buildStock(String ticker, String name, double currentPrice,
                             double dailyChange, long volume, double marketCap,
                             String sector, double startPrice, double volatility) {

        List<PricePoint> history = generateHistoricalPrices(startPrice, currentPrice, volatility);

        return Stock.builder()
                .ticker(ticker)
                .companyName(name)
                .currentPrice(currentPrice)
                .dailyChangePercent(dailyChange)
                .volume(volume)
                .marketCap(marketCap)
                .sector(sector)
                .historicalPrices(history)
                .build();
    }

    /**
     * Generates realistic daily OHLCV data for the past 6 months (~130 trading days).
     */
    private List<PricePoint> generateHistoricalPrices(double startPrice, double endPrice, double dailyVolatility) {
        List<PricePoint> prices = new ArrayList<>();
        Random rand = new Random(42); // Fixed seed for reproducibility

        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusMonths(6);

        int tradingDays = 0;
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            if (cursor.getDayOfWeek().getValue() < 6) tradingDays++;
            cursor = cursor.plusDays(1);
        }

        // Calculate daily drift to get from startPrice to endPrice
        double totalReturn = (endPrice - startPrice) / startPrice;
        double dailyDrift = totalReturn / tradingDays;

        double price = startPrice;
        cursor = startDate;

        while (!cursor.isAfter(endDate)) {
            // Skip weekends
            if (cursor.getDayOfWeek().getValue() >= 6) {
                cursor = cursor.plusDays(1);
                continue;
            }

            // Apply drift + random noise
            double change = dailyDrift + (rand.nextGaussian() * dailyVolatility);
            price = price * (1 + change);
            price = Math.max(price, 1.0);

            double open = price * (1 + rand.nextGaussian() * 0.005);
            double high = Math.max(open, price) * (1 + Math.abs(rand.nextGaussian() * 0.008));
            double low = Math.min(open, price) * (1 - Math.abs(rand.nextGaussian() * 0.008));
            long vol = (long) (50_000_000 + rand.nextGaussian() * 15_000_000);

            prices.add(PricePoint.builder()
                    .date(cursor.format(DATE_FORMATTER))
                    .open(round(open))
                    .high(round(high))
                    .low(round(low))
                    .close(round(price))
                    .volume(Math.abs(vol))
                    .build());

            cursor = cursor.plusDays(1);
        }

        return prices;
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
