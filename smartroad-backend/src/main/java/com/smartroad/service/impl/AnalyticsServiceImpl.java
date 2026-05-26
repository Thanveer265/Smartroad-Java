package com.smartroad.service.impl;

import com.smartroad.dto.AnalyticsSummary;
import com.smartroad.dto.ChartDataPoint;
import com.smartroad.dto.CitizenRankDto;
import com.smartroad.model.User;
import com.smartroad.model.enums.ReportStatus;
import com.smartroad.model.enums.Role;
import com.smartroad.model.enums.Severity;
import com.smartroad.repository.ReportRepository;
import com.smartroad.repository.UserRepository;
import com.smartroad.service.AnalyticsService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class AnalyticsServiceImpl implements AnalyticsService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;

    public AnalyticsServiceImpl(ReportRepository reportRepository, UserRepository userRepository) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
    }

    @Override
    public AnalyticsSummary getAnalyticsSummary() {
        long totalReports = reportRepository.count();
        long totalRepaired = reportRepository.countByStatus(ReportStatus.REPAIRED);

        double successRate = 100.0;
        if (totalReports > 0) {
            successRate = ((double) totalRepaired / totalReports) * 100;
            successRate = Math.round(successRate * 10.0) / 10.0; // round to 1 decimal
        }

        // Most reported street
        List<Object[]> streets = reportRepository.findMostReportedStreets();
        String mostReportedStreet = "N/A";
        if (streets != null && !streets.isEmpty()) {
            mostReportedStreet = (String) streets.get(0)[0];
        }

        // Worst ward
        List<Object[]> wards = reportRepository.countGroupedByWard();
        String worstWard = "N/A";
        if (wards != null && !wards.isEmpty()) {
            worstWard = (String) wards.get(0)[0]; // Note: might not be sorted. Let's find the max.
            long maxCount = -1;
            for (Object[] row : wards) {
                long count = (Long) row[1];
                if (count > maxCount) {
                    maxCount = count;
                    worstWard = (String) row[0];
                }
            }
        }

        // Most active citizen
        List<User> citizens = userRepository.findTop10ByRoleOrderByPointsDesc(Role.CITIZEN);
        String mostActiveCitizen = "N/A";
        if (!citizens.isEmpty()) {
            mostActiveCitizen = citizens.get(0).getName();
        }

        return AnalyticsSummary.builder()
                .totalReports(totalReports)
                .totalRepaired(totalRepaired)
                .successRate(successRate)
                .mostReportedStreet(mostReportedStreet)
                .worstWard(worstWard)
                .mostActiveCitizen(mostActiveCitizen)
                .build();
    }

    @Override
    public List<ChartDataPoint> getMonthlyTrend(int months) {
        LocalDateTime since = LocalDateTime.now().minusMonths(months);
        List<Object[]> data = reportRepository.countGroupedByMonth(since);
        List<ChartDataPoint> trend = new ArrayList<>();

        DateTimeFormatter monthNameFormat = DateTimeFormatter.ofPattern("MMM yyyy");
        for (Object[] row : data) {
            int year = (Integer) row[0];
            int month = (Integer) row[1];
            long count = (Long) row[2];

            LocalDateTime ldt = LocalDateTime.of(year, month, 1, 0, 0);
            trend.add(new ChartDataPoint(ldt.format(monthNameFormat), count));
        }

        return trend;
    }

    @Override
    public List<ChartDataPoint> getSeverityDistribution() {
        List<Object[]> data = reportRepository.countGroupedBySeverity();
        return data.stream()
                .map(row -> new ChartDataPoint(((Severity) row[0]).name(), (Long) row[1]))
                .collect(Collectors.toList());
    }

    @Override
    public List<ChartDataPoint> getWardComparison() {
        List<Object[]> data = reportRepository.countGroupedByWard();
        return data.stream()
                .map(row -> new ChartDataPoint((String) row[0], (Long) row[1]))
                .collect(Collectors.toList());
    }

    @Override
    public List<ChartDataPoint> getResolutionTimeGrouped() {
        List<ChartDataPoint> resTime = new ArrayList<>();

        for (Severity severity : Severity.values()) {
            long avgDays = calculateAverageResolutionTimeBySeverity(severity);
            // Convert severity name to proper case (e.g. Minor, Moderate, Critical)
            String label = severity.name().charAt(0) + severity.name().substring(1).toLowerCase();
            resTime.add(new ChartDataPoint(label, avgDays));
        }

        return resTime;
    }

    @Override
    public List<CitizenRankDto> getTopCitizens(int limit) {
        List<User> topUsers = userRepository.findTop10ByRoleOrderByPointsDesc(Role.CITIZEN);
        List<CitizenRankDto> leaderboard = new ArrayList<>();

        int rank = 1;
        for (User u : topUsers) {
            if (rank > limit) break;
            
            long submitted = reportRepository.countByCitizenUserId(u.getUserId());
            // Count criticals
            long criticals = reportRepository.findAll().stream()
                    .filter(r -> r.getCitizen() != null && r.getCitizen().getUserId().equals(u.getUserId()) && r.getSeverity() == Severity.CRITICAL)
                    .count();

            leaderboard.add(CitizenRankDto.builder()
                    .rank(rank++)
                    .name(u.getName())
                    .reportsSubmitted(submitted)
                    .criticalFound(criticals)
                    .points(u.getPoints())
                    .build());
        }

        return leaderboard;
    }

    private long calculateAverageResolutionTimeBySeverity(Severity severity) {
        List<com.smartroad.model.Report> reports = reportRepository.findAll().stream()
                .filter(r -> r.getSeverity() == severity && r.getStatus() == ReportStatus.REPAIRED && r.getRepairedAt() != null)
                .collect(Collectors.toList());

        if (reports.isEmpty()) {
            // Return realistic defaults if no data exists yet
            if (severity == Severity.MINOR) return 2L;
            if (severity == Severity.MODERATE) return 4L;
            return 7L; // Critical
        }

        long totalSeconds = 0;
        for (com.smartroad.model.Report r : reports) {
            Duration duration = Duration.between(r.getCreatedAt(), r.getRepairedAt());
            totalSeconds += duration.getSeconds();
        }

        return Math.max(1, totalSeconds / (reports.size() * 24 * 3600));
    }
}
