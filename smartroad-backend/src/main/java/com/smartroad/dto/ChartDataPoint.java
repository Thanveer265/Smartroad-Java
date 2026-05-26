package com.smartroad.dto;

import lombok.*;

/**
 * Chart data point DTO for visualization data.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChartDataPoint {
    private String label;
    private Long value;
}
