package com.smartroad.model;

import com.smartroad.model.enums.*;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Report entity representing a pothole report submitted by a citizen.
 * Tracks the full lifecycle from submission to repair.
 */
@Entity
@Table(name = "reports")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer reportId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "citizen_id", nullable = false)
    private User citizen;

    @Column(nullable = false)
    private String imagePath;

    private String afterImagePath;

    private Double latitude;

    private Double longitude;

    private String streetName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "ward_id")
    private Ward ward;

    @Enumerated(EnumType.STRING)
    private Severity severity;

    private Integer severityScore;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportStatus status = ReportStatus.REPORTED;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "assigned_worker_id")
    private User assignedWorker;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    private InputMethod inputMethod;

    @Builder.Default
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime repairedAt;

    @Builder.Default
    private Boolean isDuplicate = false;

    private String duplicateGroupId;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = ReportStatus.REPORTED;
        }
        if (isDuplicate == null) {
            isDuplicate = false;
        }
    }
}
