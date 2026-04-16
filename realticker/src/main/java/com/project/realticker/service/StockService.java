package com.project.realticker.service;


import com.project.realticker.model.PricePoint;
import com.project.realticker.model.Stock;
import com.project.realticker.model.StockAnalysis;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class StockService {

    private static final Logger log = LoggerFactory.getLogger(StockService.class);

    private final MockStockDataService mockStockDataService;
    private final HuggingFaceService huggingFaceService;

    @Value("${use.real.api:false}")
    private boolean useRealApi;

    public StockService(MockStockDataService mockStockDataService, HuggingFaceService huggingFaceService) {
        this.mockStockDataService = mockStockDataService;
        this.huggingFaceService = huggingFaceService;
    }

    /**
     * Returns top 10 stocks (without historical data for performance).
     */
    public List<Stock> getTop10Stocks() {
        log.info("Fetching top 10 stocks");
        List<Stock> stocks = mockStockDataService.getTop10Stocks();
        // Strip historical prices for the list view (saves bandwidth)
        stocks.forEach(s -> s.setHistoricalPrices(null));
        return stocks;
    }

    /**
     * Returns 6-month historical prices for a specific ticker.
     */
    public Optional<List<PricePoint>> getStockHistory(String ticker) {
        log.info("Fetching history for ticker: {}", ticker);
        List<PricePoint> history = mockStockDataService.getHistoricalData(ticker.toUpperCase());
        if (history.isEmpty()) return Optional.empty();
        return Optional.of(history);
    }

    /**
     * Analyzes a stock using the HuggingFace LLM (or fallback).
     */
    public Optional<StockAnalysis> analyzeStock(String ticker) {
        log.info("Analyzing stock: {}", ticker);

        Optional<Stock> stockOpt = mockStockDataService.getTop10Stocks().stream()
                .filter(s -> s.getTicker().equalsIgnoreCase(ticker))
                .findFirst();

        if (stockOpt.isEmpty()) {
            log.warn("Ticker not found: {}", ticker);
            return Optional.empty();
        }

        Stock stock = stockOpt.get();
        StockAnalysis analysis = huggingFaceService.analyzeStock(stock);
        return Optional.of(analysis);
    }
}