package com.smartroad.controller;

import com.smartroad.model.RoadHealth;
import com.smartroad.model.RiskZone;
import com.smartroad.repository.RoadHealthRepository;
import com.smartroad.repository.RiskZoneRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Controller to serve GIS maps data layers (Heatmap points, Road Health overlays, and Predicted Risk zones).
 */
@RestController
@RequestMapping("/api/map")
public class MapController {

    private final RoadHealthRepository roadHealthRepository;
    private final RiskZoneRepository riskZoneRepository;

    public MapController(RoadHealthRepository roadHealthRepository,
                         RiskZoneRepository riskZoneRepository) {
        this.roadHealthRepository = roadHealthRepository;
        this.riskZoneRepository = riskZoneRepository;
    }

    /**
     * Get calculated road health index scores for city segments.
     */
    @GetMapping("/road-health")
    public ResponseEntity<List<RoadHealth>> getRoadHealth() {
        return ResponseEntity.ok(roadHealthRepository.findAll());
    }

    /**
     * Get future AI predicted risk zones.
     */
    @GetMapping("/risk-zones")
    public ResponseEntity<List<RiskZone>> getRiskZones() {
        return ResponseEntity.ok(riskZoneRepository.findAll());
    }
}
