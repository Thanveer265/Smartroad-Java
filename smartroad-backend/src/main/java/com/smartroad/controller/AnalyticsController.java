package com.smartroad.controller;

import com.smartroad.dto.AnalyticsSummary;
import com.smartroad.dto.ChartDataPoint;
import com.smartroad.dto.CitizenRankDto;
import com.smartroad.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/summary")
    public ResponseEntity<AnalyticsSummary> getSummary() {
        return ResponseEntity.ok(analyticsService.getAnalyticsSummary());
    }

    @GetMapping("/monthly-trend")
    public ResponseEntity<List<ChartDataPoint>> getMonthlyTrend(@RequestParam(defaultValue = "12") int months) {
        return ResponseEntity.ok(analyticsService.getMonthlyTrend(months));
    }

    @GetMapping("/severity-distribution")
    public ResponseEntity<List<ChartDataPoint>> getSeverityDistribution() {
        return ResponseEntity.ok(analyticsService.getSeverityDistribution());
    }

    @GetMapping("/ward-comparison")
    public ResponseEntity<List<ChartDataPoint>> getWardComparison() {
        return ResponseEntity.ok(analyticsService.getWardComparison());
    }

    @GetMapping("/resolution-time")
    public ResponseEntity<List<ChartDataPoint>> getResolutionTime() {
        return ResponseEntity.ok(analyticsService.getResolutionTimeGrouped());
    }

    @GetMapping("/top-citizens")
    public ResponseEntity<List<CitizenRankDto>> getTopCitizens(@RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(analyticsService.getTopCitizens(limit));
    }
}
