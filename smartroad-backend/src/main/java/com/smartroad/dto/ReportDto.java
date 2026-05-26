package com.smartroad.dto;

import lombok.*;
import java.time.LocalDateTime;

/**
 * Report DTO for API responses containing flattened report data
 * with related entity names for display purposes.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportDto {
    private Integer reportId;
    private Integer citizenId;
    private String citizenName;
    private String imagePath;
    private String afterImagePath;
    private Double latitude;
    private Double longitude;
    private String streetName;
    private Integer wardId;
    private String wardName;
    private String severity;
    private Integer severityScore;
    private String status;
    private Integer assignedWorkerId;
    private String workerName;
    private String description;
    private String inputMethod;
    private LocalDateTime createdAt;
    private LocalDateTime repairedAt;
    private Boolean isDuplicate;
    private String duplicateGroupId;
}
