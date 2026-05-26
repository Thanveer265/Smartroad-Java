package com.smartroad.util;

import com.smartroad.model.enums.Severity;

/**
 * Utility class for calculating pothole severity from contour area measurements.
 * Uses linear interpolation within defined severity ranges.
 */
public class SeverityCalculator {

    private static final double MINOR_MAX_AREA = 5000.0;
    private static final double MODERATE_MAX_AREA = 15000.0;

    /**
     * Classifies severity based on total contour area.
     *
     * @param totalArea total contour area in pixels
     * @return Severity level (MINOR, MODERATE, or CRITICAL)
     */
    public static Severity classify(double totalArea) {
        if (totalArea < MINOR_MAX_AREA) {
            return Severity.MINOR;
        } else if (totalArea < MODERATE_MAX_AREA) {
            return Severity.MODERATE;
        } else {
            return Severity.CRITICAL;
        }
    }

    /**
     * Calculates a severity score (1-100) using linear interpolation within each range.
     * <ul>
     *   <li>MINOR: area 0-5000 maps to score 1-33</li>
     *   <li>MODERATE: area 5000-15000 maps to score 34-66</li>
     *   <li>CRITICAL: area 15000-30000 maps to score 67-100 (capped at 100)</li>
     * </ul>
     *
     * @param totalArea total contour area in pixels
     * @return severity score between 1 and 100
     */
    public static int calculateScore(double totalArea) {
        if (totalArea < MINOR_MAX_AREA) {
            // Linear interpolation: 0 -> 1, 5000 -> 33
            double ratio = totalArea / MINOR_MAX_AREA;
            return Math.max(1, (int) (1 + ratio * 32));
        } else if (totalArea < MODERATE_MAX_AREA) {
            // Linear interpolation: 5000 -> 34, 15000 -> 66
            double ratio = (totalArea - MINOR_MAX_AREA) / (MODERATE_MAX_AREA - MINOR_MAX_AREA);
            return (int) (34 + ratio * 32);
        } else {
            // Linear interpolation: 15000 -> 67, 30000+ -> 100
            double maxCriticalArea = 30000.0;
            double ratio = Math.min(1.0, (totalArea - MODERATE_MAX_AREA) / (maxCriticalArea - MODERATE_MAX_AREA));
            return (int) (67 + ratio * 33);
        }
    }
}
