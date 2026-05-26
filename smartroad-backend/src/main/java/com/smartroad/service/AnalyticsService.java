package com.smartroad.service;

import com.smartroad.dto.AnalyticsSummary;
import com.smartroad.dto.ChartDataPoint;
import com.smartroad.dto.CitizenRankDto;

import java.util.List;

public interface AnalyticsService {
    AnalyticsSummary getAnalyticsSummary();
    List<ChartDataPoint> getMonthlyTrend(int months);
    List<ChartDataPoint> getSeverityDistribution();
    List<ChartDataPoint> getWardComparison();
    List<ChartDataPoint> getResolutionTimeGrouped();
    List<CitizenRankDto> getTopCitizens(int limit);
}
