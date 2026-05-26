package com.smartroad.scheduler;

import com.smartroad.model.Report;
import com.smartroad.model.RoadHealth;
import com.smartroad.model.Ward;
import com.smartroad.model.enums.ReportStatus;
import com.smartroad.repository.ReportRepository;
import com.smartroad.repository.RoadHealthRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@Slf4j
public class RoadHealthScheduler {

    private final ReportRepository reportRepository;
    private final RoadHealthRepository roadHealthRepository;

    public RoadHealthScheduler(ReportRepository reportRepository, RoadHealthRepository roadHealthRepository) {
        this.reportRepository = reportRepository;
        this.roadHealthRepository = roadHealthRepository;
    }

    /**
     * Executes nightly at 2:00 AM to update all road segment health scores.
     */
    @Scheduled(cron = "0 0 2 * * ?")
    @Transactional
    public void scheduledRecalculate() {
        log.info("Starting scheduled nightly road health recalculation...");
        recalculateRoadHealth();
    }

    /**
     * Executes on application startup to ensure we have initial segment scores.
     */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void onStartup() {
        log.info("Executing startup road health calculation...");
        recalculateRoadHealth();
    }

    public void recalculateRoadHealth() {
        try {
            List<Report> allReports = reportRepository.findAll();
            if (allReports.isEmpty()) {
                log.info("No reports found in system. Skipping road health recalculation.");
                return;
            }

            // Group reports by street name and ward combination
            Map<String, Map<Ward, List<Report>>> groupedReports = allReports.stream()
                    .filter(r -> r.getStreetName() != null && r.getWard() != null)
                    .collect(Collectors.groupingBy(
                            Report::getStreetName,
                            Collectors.groupingBy(Report::getWard)
                    ));

            for (Map.Entry<String, Map<Ward, List<Report>>> streetEntry : groupedReports.entrySet()) {
                String streetName = streetEntry.getKey();
                for (Map.Entry<Ward, List<Report>> wardEntry : streetEntry.getValue().entrySet()) {
                    Ward ward = wardEntry.getKey();
                    List<Report> streetWardReports = wardEntry.getValue();

                    // Count active potholes (not repaired or closed)
                    long activePotholes = streetWardReports.stream()
                            .filter(r -> r.getStatus() != ReportStatus.REPAIRED && r.getStatus() != ReportStatus.CLOSED)
                            .count();

                    // Calculate score: starts at 100, drops by 15 points per active pothole
                    int healthScore = (int) (100 - (activePotholes * 15));
                    healthScore = Math.max(0, healthScore);

                    // Check if record exists
                    RoadHealth health = roadHealthRepository.findByStreetNameAndWardWardId(streetName, ward.getWardId())
                            .orElse(null);

                    if (health == null) {
                        health = RoadHealth.builder()
                                .streetName(streetName)
                                .ward(ward)
                                .healthScore(healthScore)
                                .activePotholes((int) activePotholes)
                                .lastUpdated(LocalDateTime.now())
                                .build();
                    } else {
                        health.setHealthScore(healthScore);
                        health.setActivePotholes((int) activePotholes);
                        health.setLastUpdated(LocalDateTime.now());
                    }

                    roadHealthRepository.save(health);
                }
            }

            log.info("Road segment health scores recalculated successfully.");
        } catch (Exception e) {
            log.error("Error during road health recalculation: {}", e.getMessage(), e);
        }
    }
}
