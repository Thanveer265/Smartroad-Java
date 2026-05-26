package com.smartroad.dto;

import lombok.*;

/**
 * Citizen ranking DTO for the leaderboard/gamification feature.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CitizenRankDto {
    private int rank;
    private String name;
    private long reportsSubmitted;
    private long criticalFound;
    private int points;
}
