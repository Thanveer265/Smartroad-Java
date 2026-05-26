package com.smartroad.dto;

import lombok.*;

/**
 * Report submission request DTO carrying pothole location and details.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportRequest {
    private Double latitude;
    private Double longitude;
    private String streetName;
    private Integer wardId;
    private String description;
    private String inputMethod;
}
