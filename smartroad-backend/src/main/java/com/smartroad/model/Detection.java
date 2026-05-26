package com.smartroad.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Detection entity storing the computer vision analysis results
 * for a pothole report, including contour metrics and bounding box.
 */
@Entity
@Table(name = "detections")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Detection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer detectionId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "report_id", nullable = false)
    private Report report;

    private double contourArea;

    private double edgeDensity;

    private double confidence;

    private boolean detected;

    private int boundingBoxX;
    private int boundingBoxY;
    private int boundingBoxW;
    private int boundingBoxH;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime processedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (processedAt == null) {
            processedAt = LocalDateTime.now();
        }
    }
}
