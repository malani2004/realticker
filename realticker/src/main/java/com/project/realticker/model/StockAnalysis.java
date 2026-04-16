package com.project.realticker.model;




import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockAnalysis {
    private String ticker;
    private String trend;           // Upward / Downward / Sideways
    private String riskLevel;       // Low / Medium / High
    private String suggestedAction; // Long-term investment / Short-term watch / Avoid
    private String reasoning;
    private String fullAnalysis;
    private String disclaimer;
    private long analysisTimestamp;
}