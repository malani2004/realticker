package com.project.realticker.service;



import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.realticker.model.PricePoint;
import com.project.realticker.model.Stock;
import com.project.realticker.model.StockAnalysis;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class HuggingFaceService {

    private static final Logger log = LoggerFactory.getLogger(HuggingFaceService.class);

    @Value("${huggingface.api.key}")
    private String apiKey;

    @Value("${huggingface.api.url}")
    private String apiUrl;

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    public HuggingFaceService(WebClient webClient) {
        this.webClient = webClient;
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Calls HuggingFace Inference API to analyze stock history.
     * Falls back to rule-based analysis if API call fails.
     */
    public StockAnalysis analyzeStock(Stock stock) {
        List<PricePoint> history = stock.getHistoricalPrices();
        String prompt = buildPrompt(stock, history);

        try {
            String rawResponse = callHuggingFaceAPI(prompt);
            return parseAnalysisResponse(stock.getTicker(), rawResponse, history);
        } catch (Exception e) {
            log.warn("HuggingFace API call failed for {}: {}. Using rule-based fallback.", stock.getTicker(), e.getMessage());
            return fallbackAnalysis(stock);
        }
    }

    /**
     * Builds a structured prompt for the LLM.
     */
    private String buildPrompt(Stock stock, List<PricePoint> history) {
        // Summarize last 6 months of prices as a compact string
        String priceSummary = history.stream()
                .map(p -> p.getDate() + ":" + p.getClose())
                .collect(Collectors.joining(", "));

        double firstPrice = history.isEmpty() ? stock.getCurrentPrice() : history.get(0).getClose();
        double lastPrice = history.isEmpty() ? stock.getCurrentPrice() : history.get(history.size() - 1).getClose();
        double growth = ((lastPrice - firstPrice) / firstPrice) * 100;

        return String.format("""
                [INST] You are a financial analyst. Analyze the following stock data and provide investment insights.
                
                Stock: %s (%s)
                Sector: %s
                Current Price: $%.2f
                6-Month Price Change: %.2f%%
                Daily Volume: %,d
                
                6-Month Historical Prices (date:close):
                %s
                
                Please analyze the trend, volatility, and provide investment guidance for a beginner investor.
                
                Respond in this exact format:
                TREND: [Upward/Downward/Sideways]
                RISK: [Low/Medium/High]
                ACTION: [Long-term investment/Short-term watch/Avoid]
                REASON: [2-3 sentence explanation]
                ANALYSIS: [3-4 sentence detailed analysis including trend, volatility, and key observations]
                [/INST]
                """,
                stock.getTicker(), stock.getCompanyName(), stock.getSector(),
                stock.getCurrentPrice(), growth, stock.getVolume(), priceSummary);
    }

    /**
     * Makes the actual HTTP POST to HuggingFace Inference API.
     */
    private String callHuggingFaceAPI(String prompt) {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("inputs", prompt);
        requestBody.put("parameters", Map.of(
                "max_new_tokens", 400,
                "temperature", 0.7,
                "return_full_text", false
        ));

        String response = webClient.post()
                .uri(apiUrl)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .block();

        // HuggingFace returns an array: [{"generated_text": "..."}]
        try {
            JsonNode node = objectMapper.readTree(response);
            if (node.isArray() && node.size() > 0) {
                return node.get(0).get("generated_text").asText();
            }
        } catch (Exception e) {
            log.error("Failed to parse HuggingFace response: {}", response);
        }

        return response;
    }

    /**
     * Parses LLM text response into a StockAnalysis object.
     */
    private StockAnalysis parseAnalysisResponse(String ticker, String response, List<PricePoint> history) {
        String trend = extractField(response, "TREND:", "Sideways");
        String risk = extractField(response, "RISK:", "Medium");
        String action = extractField(response, "ACTION:", "Short-term watch");
        String reason = extractField(response, "REASON:", "Insufficient data for analysis.");
        String analysis = extractField(response, "ANALYSIS:", response);

        return StockAnalysis.builder()
                .ticker(ticker)
                .trend(trend)
                .riskLevel(risk)
                .suggestedAction(action)
                .reasoning(reason)
                .fullAnalysis(analysis)
                .disclaimer("This is AI-generated analysis and not financial advice. Always consult a qualified financial advisor before making investment decisions.")
                .analysisTimestamp(System.currentTimeMillis())
                .build();
    }

    /**
     * Extracts a field value from the LLM's formatted text response.
     */
    private String extractField(String text, String prefix, String defaultValue) {
        int idx = text.indexOf(prefix);
        if (idx == -1) return defaultValue;
        int start = idx + prefix.length();
        int end = text.indexOf("\n", start);
        String value = end == -1 ? text.substring(start) : text.substring(start, end);
        return value.trim();
    }

    /**
     * Rule-based fallback analysis when the LLM API is unavailable.
     * Uses basic technical indicators computed from historical prices.
     */
    private StockAnalysis fallbackAnalysis(Stock stock) {
        List<PricePoint> history = stock.getHistoricalPrices();

        if (history.isEmpty()) {
            return StockAnalysis.builder()
                    .ticker(stock.getTicker())
                    .trend("Sideways")
                    .riskLevel("Medium")
                    .suggestedAction("Short-term watch")
                    .reasoning("Insufficient historical data to perform analysis.")
                    .fullAnalysis("No historical price data is available for this stock.")
                    .disclaimer("This is AI-generated analysis and not financial advice.")
                    .analysisTimestamp(System.currentTimeMillis())
                    .build();
        }

        double firstPrice = history.get(0).getClose();
        double lastPrice = history.get(history.size() - 1).getClose();
        double priceChange = ((lastPrice - firstPrice) / firstPrice) * 100;

        // Calculate average daily volatility (std deviation of daily returns)
        double[] returns = new double[history.size() - 1];
        for (int i = 1; i < history.size(); i++) {
            returns[i - 1] = (history.get(i).getClose() - history.get(i - 1).getClose()) / history.get(i - 1).getClose();
        }
        double meanReturn = 0;
        for (double r : returns) meanReturn += r;
        meanReturn /= returns.length;

        double variance = 0;
        for (double r : returns) variance += Math.pow(r - meanReturn, 2);
        double volatility = Math.sqrt(variance / returns.length) * 100;

        // Simple 20-day and 50-day moving average crossover
        double ma20 = computeMA(history, 20);
        double ma50 = computeMA(history, 50);

        // Determine trend
        String trend;
        if (priceChange > 5 && ma20 > ma50) {
            trend = "Upward";
        } else if (priceChange < -5 && ma20 < ma50) {
            trend = "Downward";
        } else {
            trend = "Sideways";
        }

        // Determine risk
        String risk;
        if (volatility < 1.5) risk = "Low";
        else if (volatility < 3.0) risk = "Medium";
        else risk = "High";

        // Determine action
        String action;
        String reason;
        if (trend.equals("Upward") && !risk.equals("High")) {
            action = "Long-term investment";
            reason = String.format("%s has shown a %.1f%% gain over 6 months with %s volatility. The upward trend and strong momentum make it a candidate for long-term holding.", stock.getTicker(), priceChange, risk.toLowerCase());
        } else if (risk.equals("High")) {
            action = "Short-term watch";
            reason = String.format("%s shows high daily price volatility of %.2f%%. This stock carries significant risk and requires close monitoring before committing capital.", stock.getTicker(), volatility);
        } else if (trend.equals("Downward")) {
            action = "Avoid";
            reason = String.format("%s has declined %.1f%% over 6 months. The downward momentum and negative trend signal caution. Wait for signs of reversal before considering entry.", stock.getTicker(), Math.abs(priceChange));
        } else {
            action = "Short-term watch";
            reason = String.format("%s is trading sideways with %.1f%% change over 6 months. No clear directional trend has been established yet.", stock.getTicker(), priceChange);
        }

        String analysis = String.format(
                "%s (%s) has moved %.1f%% over the past 6 months, from $%.2f to $%.2f. " +
                        "The stock exhibits %s daily volatility (~%.2f%% per day). " +
                        "The 20-day moving average ($%.2f) is %s the 50-day moving average ($%.2f), confirming a %s trend. " +
                        "Volume averages approximately %,d shares per session. %s",
                stock.getTicker(), stock.getCompanyName(), priceChange, firstPrice, lastPrice,
                risk.toLowerCase(), volatility, ma20,
                ma20 >= ma50 ? "above" : "below", ma50,
                trend.toLowerCase(), stock.getVolume(), reason
        );

        return StockAnalysis.builder()
                .ticker(stock.getTicker())
                .trend(trend)
                .riskLevel(risk)
                .suggestedAction(action)
                .reasoning(reason)
                .fullAnalysis(analysis)
                .disclaimer("This is AI-generated analysis and not financial advice. Always consult a qualified financial advisor before making investment decisions.")
                .analysisTimestamp(System.currentTimeMillis())
                .build();
    }

    /**
     * Computes simple moving average for last N days.
     */
    private double computeMA(List<PricePoint> history, int period) {
        int size = history.size();
        if (size < period) period = size;
        double sum = 0;
        for (int i = size - period; i < size; i++) {
            sum += history.get(i).getClose();
        }
        return Math.round((sum / period) * 100.0) / 100.0;
    }
}