package com.smartroad.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * RiskZone entity representing predicted pothole hazard zones.
 * Incorporates rainfall probability, historical defect recurrence, and confidence scores.
 */
@Entity
@Table(name = "risk_zones")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RiskZone {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer zoneId;

    @Column(nullable = false)
    private String streetName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "ward_id", nullable = false)
    private Ward ward;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(nullable = false)
    private Integer confidenceScore;

    @Column(nullable = false)
    private String reason;

    @Column(nullable = false)
    private Integer predictedPotholes;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
