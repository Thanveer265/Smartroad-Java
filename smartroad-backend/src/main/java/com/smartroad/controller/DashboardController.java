package com.smartroad.controller;

import com.smartroad.dto.ChartDataPoint;
import com.smartroad.dto.DashboardSummary;
import com.smartroad.dto.ReportDto;
import com.smartroad.model.enums.Severity;
import com.smartroad.repository.ReportRepository;
import com.smartroad.service.DashboardService;
import com.smartroad.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final ReportService reportService;
    private final ReportRepository reportRepository;

    public DashboardController(DashboardService dashboardService,
                               ReportService reportService,
                               ReportRepository reportRepository) {
        this.dashboardService = dashboardService;
        this.reportService = reportService;
        this.reportRepository = reportRepository;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummary> getSummary() {
        return ResponseEntity.ok(dashboardService.getDashboardSummary());
    }

    @GetMapping("/recent")
    public ResponseEntity<List<ReportDto>> getRecent(@RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(reportService.getRecentReports(limit));
    }

    @GetMapping("/chart/daily")
    public ResponseEntity<List<ChartDataPoint>> getDailyChart() {
        LocalDateTime since = LocalDateTime.now().minusDays(14);
        List<Object[]> rawData = reportRepository.countGroupedByDate(since);
        List<ChartDataPoint> chartPoints = new ArrayList<>();

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("dd MMM");
        for (Object[] row : rawData) {
            LocalDate date;
            if (row[0] instanceof Date) {
                date = ((Date) row[0]).toLocalDate();
            } else if (row[0] instanceof LocalDate) {
                date = (LocalDate) row[0];
            } else if (row[0] instanceof java.util.Date) {
                date = new java.sql.Date(((java.util.Date) row[0]).getTime()).toLocalDate();
            } else {
                continue;
            }
            long count = (Long) row[1];
            chartPoints.add(new ChartDataPoint(date.format(dtf), count));
        }

        // Fallback data if empty so chart doesn't look blank
        if (chartPoints.isEmpty()) {
            for (int i = 14; i >= 0; i--) {
                LocalDate date = LocalDate.now().minusDays(i);
                chartPoints.add(new ChartDataPoint(date.format(dtf), 0L));
            }
        }

        return ResponseEntity.ok(chartPoints);
    }

    @GetMapping("/chart/severity")
    public ResponseEntity<List<ChartDataPoint>> getSeverityChart() {
        List<Object[]> rawData = reportRepository.countGroupedBySeverity();
        List<ChartDataPoint> chartPoints = rawData.stream()
                .map(row -> {
                    String label = ((Severity) row[0]).name();
                    // proper casing (e.g. Minor, Moderate, Critical)
                    label = label.charAt(0) + label.substring(1).toLowerCase();
                    return new ChartDataPoint(label, (Long) row[1]);
                })
                .collect(Collectors.toList());

        // Fallback
        if (chartPoints.isEmpty()) {
            chartPoints.add(new ChartDataPoint("Minor", 0L));
            chartPoints.add(new ChartDataPoint("Moderate", 0L));
            chartPoints.add(new ChartDataPoint("Critical", 0L));
        }

        return ResponseEntity.ok(chartPoints);
    }
}
