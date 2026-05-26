package com.smartroad.controller;

import com.smartroad.dto.DetectionResponse;
import com.smartroad.dto.ReportDto;
import com.smartroad.dto.ReportRequest;
import com.smartroad.service.DetectionService;
import com.smartroad.service.ReportService;
import lombok.Data;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api")
public class ReportController {

    private final ReportService reportService;
    private final DetectionService detectionService;

    public ReportController(ReportService reportService, DetectionService detectionService) {
        this.reportService = reportService;
        this.detectionService = detectionService;
    }

    @GetMapping("/reports")
    public ResponseEntity<Page<ReportDto>> getReports(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer wardId,
            @RequestParam(required = false) String dateFrom,
            @RequestParam(required = false) String dateTo,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        PageRequest pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<ReportDto> reports = reportService.getReports(severity, status, wardId, dateFrom, dateTo, search, pageable);
        return ResponseEntity.ok(reports);
    }

    @GetMapping("/reports/{id}")
    public ResponseEntity<ReportDto> getReportById(@PathVariable Integer id) {
        return ResponseEntity.ok(reportService.getReportById(id));
    }

    @PostMapping(value = "/report/submit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ReportDto> submitReport(
            @RequestParam("image") MultipartFile image,
            @RequestParam("latitude") Double latitude,
            @RequestParam("longitude") Double longitude,
            @RequestParam("streetName") String streetName,
            @RequestParam("wardId") Integer wardId,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "inputMethod", defaultValue = "MANUAL") String inputMethod) throws IOException {

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Integer)) {
            return ResponseEntity.status(401).build();
        }
        Integer citizenId = (Integer) auth.getPrincipal();

        ReportRequest request = ReportRequest.builder()
                .latitude(latitude)
                .longitude(longitude)
                .streetName(streetName)
                .wardId(wardId)
                .description(description)
                .inputMethod(inputMethod)
                .build();

        ReportDto result = reportService.submitReport(citizenId, request, image.getBytes(), image.getOriginalFilename());
        return ResponseEntity.ok(result);
    }

    @PutMapping("/reports/{id}/status")
    public ResponseEntity<ReportDto> updateStatusJson(
            @PathVariable Integer id,
            @RequestBody StatusRequest statusRequest) throws IOException {
        ReportDto result = reportService.updateStatus(id, statusRequest.getStatus(), null, null);
        return ResponseEntity.ok(result);
    }

    @PostMapping(value = "/reports/{id}/repair", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ReportDto> updateStatusMultipart(
            @PathVariable Integer id,
            @RequestParam("image") MultipartFile image) throws IOException {
        ReportDto result = reportService.updateStatus(id, "REPAIRED", image.getBytes(), image.getOriginalFilename());
        return ResponseEntity.ok(result);
    }

    @PutMapping("/reports/{id}/assign")
    public ResponseEntity<ReportDto> assignWorker(
            @PathVariable Integer id,
            @RequestBody AssignRequest assignRequest) {
        ReportDto result = reportService.assignWorker(id, assignRequest.getWorkerId());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/reports/export")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer wardId) {

        byte[] csvBytes = reportService.exportReportsCsv(severity, status, wardId);
        
        String filename = "reports_" + System.currentTimeMillis() + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + filename)
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csvBytes);
    }

    @PostMapping(value = "/detect/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DetectionResponse> analyzeImage(@RequestParam("image") MultipartFile image) throws IOException {
        DetectionResponse response = detectionService.analyzeImage(image.getBytes(), image.getOriginalFilename());
        return ResponseEntity.ok(response);
    }

    @Data
    public static class StatusRequest {
        private String status;
    }

    @Data
    public static class AssignRequest {
        private Integer workerId;
    }
}
