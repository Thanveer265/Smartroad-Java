package com.smartroad.dto;

import lombok.*;

/**
 * Analytics summary DTO with aggregate system statistics.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsSummary {
    private long totalReports;
    private long totalRepaired;
    private double successRate;
    private String mostReportedStreet;
    private String worstWard;
    private String mostActiveCitizen;
}
