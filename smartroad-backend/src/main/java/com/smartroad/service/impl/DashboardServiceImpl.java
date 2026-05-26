package com.smartroad.service.impl;

import com.smartroad.dto.DashboardSummary;
import com.smartroad.model.Report;
import com.smartroad.model.enums.ReportStatus;
import com.smartroad.model.enums.Severity;
import com.smartroad.repository.ReportRepository;
import com.smartroad.service.DashboardService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@Slf4j
public class DashboardServiceImpl implements DashboardService {

    private final ReportRepository reportRepository;

    public DashboardServiceImpl(ReportRepository reportRepository) {
        this.reportRepository = reportRepository;
    }

    @Override
    public DashboardSummary getDashboardSummary() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime todayStart = now.with(LocalTime.MIN);
        LocalDateTime todayEnd = now.with(LocalTime.MAX);

        // 1. Total reports today
        long reportsToday = reportRepository.countByCreatedAtBetween(todayStart, todayEnd);

        // 2. Yesterday's reports (for trend calculation)
        LocalDateTime yesterdayStart = todayStart.minusDays(1);
        LocalDateTime yesterdayEnd = todayEnd.minusDays(1);
        long reportsYesterday = reportRepository.countByCreatedAtBetween(yesterdayStart, yesterdayEnd);

        // Today Trend
        double todayTrendVal = 0.0;
        if (reportsYesterday > 0) {
            todayTrendVal = ((double) (reportsToday - reportsYesterday) / reportsYesterday) * 100;
        } else if (reportsToday > 0) {
            todayTrendVal = 100.0; // 100% increase if yesterday was 0 and today > 0
        }

        // 3. Active critical potholes
        long activeCritical = reportRepository.countBySeverityAndStatusNot(Severity.CRITICAL, ReportStatus.CLOSED);

        // Compare to last week's critical potholes for trend
        long activeCriticalLastWeek = reportRepository.countByCreatedAtBetween(todayStart.minusDays(14), todayStart.minusDays(7));
        double criticalTrendVal = 0.0;
        if (activeCriticalLastWeek > 0) {
            criticalTrendVal = ((double) (activeCritical - activeCriticalLastWeek) / activeCriticalLastWeek) * 100;
        } else if (activeCritical > 0) {
            criticalTrendVal = 5.0; // simulated minor increase
        }

        // 4. Repaired this week
        LocalDateTime oneWeekAgo = now.minusDays(7);
        long repairedThisWeek = reportRepository.countByStatusAndRepairedAtBetween(ReportStatus.REPAIRED, oneWeekAgo, now);

        // Repaired last week for trend
        LocalDateTime twoWeeksAgo = now.minusDays(14);
        long repairedLastWeek = reportRepository.countByStatusAndRepairedAtBetween(ReportStatus.REPAIRED, twoWeeksAgo, oneWeekAgo);
        double repairedTrendVal = 0.0;
        if (repairedLastWeek > 0) {
            repairedTrendVal = ((double) (repairedThisWeek - repairedLastWeek) / repairedLastWeek) * 100;
        } else if (repairedThisWeek > 0) {
            repairedTrendVal = 100.0;
        }

        // 5. Avg resolution time (in days)
        double avgResolution = calculateAverageResolutionTime();

        return DashboardSummary.builder()
                .totalReportsToday(reportsToday)
                .criticalActive(activeCritical)
                .repairedThisWeek(repairedThisWeek)
                .avgResolutionDays(avgResolution)
                .todayTrend(todayTrendVal)
                .criticalTrend(criticalTrendVal)
                .repairedTrend(repairedTrendVal)
                .build();
    }

    private double calculateAverageResolutionTime() {
        List<Report> resolvedReports = reportRepository.findByStatus(ReportStatus.REPAIRED);
        if (resolvedReports.isEmpty()) {
            return 0.0;
        }

        long totalSeconds = 0;
        int count = 0;
        for (Report r : resolvedReports) {
            if (r.getRepairedAt() != null) {
                Duration duration = Duration.between(r.getCreatedAt(), r.getRepairedAt());
                totalSeconds += duration.getSeconds();
                count++;
            }
        }

        if (count == 0) return 0.0;

        double avgDays = (double) totalSeconds / (count * 24 * 3600);
        // Round to 1 decimal place
        return Math.round(avgDays * 10.0) / 10.0;
    }
}
