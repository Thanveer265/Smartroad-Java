package com.smartroad.dto;

import lombok.*;
import java.util.Map;

/**
 * Detection response DTO with pothole analysis results.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DetectionResponse {
    private boolean detected;
    private String severity;
    private int severityScore;
    private double contourArea;
    private double edgeDensity;
    private double confidence;
    private String annotatedImagePath;
    private Map<String, Integer> boundingBox;
}
