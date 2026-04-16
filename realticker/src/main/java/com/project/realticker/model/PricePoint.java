package com.project.realticker.model;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PricePoint {
    private String date;
    private double open;
    private double high;
    private double low;
    private double close;
    private long volume;
}