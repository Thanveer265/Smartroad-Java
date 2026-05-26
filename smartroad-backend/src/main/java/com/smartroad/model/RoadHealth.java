package com.smartroad.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * RoadHealth entity representing the computed health score for a road segment.
 * Health scores degrade based on active potholes and are recalculated nightly.
 */
@Entity
@Table(name = "road_health")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoadHealth {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer segmentId;

    @Column(nullable = false)
    private String streetName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "ward_id", nullable = false)
    private Ward ward;

    @Builder.Default
    @Column(nullable = false)
    private Integer healthScore = 100;

    @Builder.Default
    @Column(nullable = false)
    private Integer activePotholes = 0;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime lastUpdated = LocalDateTime.now();

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        lastUpdated = LocalDateTime.now();
    }
}
