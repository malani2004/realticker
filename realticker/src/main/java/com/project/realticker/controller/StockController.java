package com.project.realticker.controller;


import com.project.realticker.model.PricePoint;
import com.project.realticker.model.Stock;
import com.project.realticker.model.StockAnalysis;
import com.project.realticker.service.StockService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

        import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/stocks")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    /**
     * GET /api/stocks/top10
     * Returns the top 10 stocks with current price, change, and volume.
     */
    @GetMapping("/top10")
    public ResponseEntity<Map<String, Object>> getTop10Stocks() {
        List<Stock> stocks = stockService.getTop10Stocks();
        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", stocks,
                "count", stocks.size(),
                "timestamp", System.currentTimeMillis()
        ));
    }

    /**
     * GET /api/stocks/{ticker}/history
     * Returns 6-month daily historical price data for a given ticker.
     */
    @GetMapping("/{ticker}/history")
    public ResponseEntity<Map<String, Object>> getStockHistory(@PathVariable String ticker) {
        Optional<List<PricePoint>> history = stockService.getStockHistory(ticker);

        if (history.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "ticker", ticker.toUpperCase(),
                "data", history.get(),
                "count", history.get().size(),
                "timestamp", System.currentTimeMillis()
        ));
    }

    /**
     * POST /api/stocks/{ticker}/analyze
     * Triggers LLM analysis for a given stock and returns investment insights.
     */
    @PostMapping("/{ticker}/analyze")
    public ResponseEntity<Map<String, Object>> analyzeStock(@PathVariable String ticker) {
        Optional<StockAnalysis> analysis = stockService.analyzeStock(ticker);

        if (analysis.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "ticker", ticker.toUpperCase(),
                "data", analysis.get(),
                "timestamp", System.currentTimeMillis()
        ));
    }

    /**
     * GET /api/stocks/health
     * Health check endpoint.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "RealTicker API",
                "timestamp", System.currentTimeMillis()
        ));
    }
}