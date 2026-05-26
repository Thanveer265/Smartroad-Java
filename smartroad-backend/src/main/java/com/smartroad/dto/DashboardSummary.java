package com.smartroad.dto;

import lombok.*;

/**
 * Dashboard summary DTO with key metrics and trend indicators.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardSummary {
    private long totalReportsToday;
    private long criticalActive;
    private long repairedThisWeek;
    private double avgResolutionDays;
    private double todayTrend;
    private double criticalTrend;
    private double repairedTrend;
}
