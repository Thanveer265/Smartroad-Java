package com.smartroad.service.impl;

import com.smartroad.dto.DetectionResponse;
import com.smartroad.dto.ReportDto;
import com.smartroad.dto.ReportRequest;
import com.smartroad.model.*;
import com.smartroad.model.enums.*;
import com.smartroad.repository.*;
import com.smartroad.service.*;
import com.smartroad.exception.BadRequestException;
import com.smartroad.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import jakarta.persistence.criteria.Predicate;
import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
@Slf4j
public class ReportServiceImpl implements ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final WardRepository wardRepository;
    private final DetectionRepository detectionRepository;
    private final ComplaintRepository complaintRepository;
    private final RewardRepository rewardRepository;

    private final DetectionService detectionService;
    private final PdfGenerationService pdfGenerationService;
    private final EmailService emailService;
    private final SimpMessagingTemplate messagingTemplate;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    public ReportServiceImpl(ReportRepository reportRepository,
                             UserRepository userRepository,
                             WardRepository wardRepository,
                             DetectionRepository detectionRepository,
                             ComplaintRepository complaintRepository,
                             RewardRepository rewardRepository,
                             DetectionService detectionService,
                             PdfGenerationService pdfGenerationService,
                             EmailService emailService,
                             SimpMessagingTemplate messagingTemplate) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
        this.wardRepository = wardRepository;
        this.detectionRepository = detectionRepository;
        this.complaintRepository = complaintRepository;
        this.rewardRepository = rewardRepository;
        this.detectionService = detectionService;
        this.pdfGenerationService = pdfGenerationService;
        this.emailService = emailService;
        this.messagingTemplate = messagingTemplate;
    }

    @Override
    public Page<ReportDto> getReports(String severity, String status, Integer wardId, 
                                       String dateFrom, String dateTo, String search, Pageable pageable) {
        
        Specification<Report> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(severity)) {
                try {
                    predicates.add(cb.equal(root.get("severity"), Severity.valueOf(severity.toUpperCase())));
                } catch (IllegalArgumentException e) {
                    // ignore invalid filter
                }
            }

            if (StringUtils.hasText(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), ReportStatus.valueOf(status.toUpperCase())));
                } catch (IllegalArgumentException e) {
                    // ignore invalid filter
                }
            }

            if (wardId != null) {
                predicates.add(cb.equal(root.get("ward").get("wardId"), wardId));
            }

            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
            if (StringUtils.hasText(dateFrom)) {
                try {
                    LocalDateTime start = LocalDate.parse(dateFrom, formatter).atStartOfDay();
                    predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), start));
                } catch (Exception e) {
                    // ignore
                }
            }

            if (StringUtils.hasText(dateTo)) {
                try {
                    LocalDateTime end = LocalDate.parse(dateTo, formatter).atTime(23, 59, 59);
                    predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), end));
                } catch (Exception e) {
                    // ignore
                }
            }

            if (StringUtils.hasText(search)) {
                String likePattern = "%" + search.toLowerCase() + "%";
                Predicate streetLike = cb.like(cb.lower(root.get("streetName")), likePattern);
                Predicate descLike = cb.like(cb.lower(root.get("description")), likePattern);
                predicates.add(cb.or(streetLike, descLike));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Report> reportPage = reportRepository.findAll(spec, pageable);
        List<ReportDto> dtos = reportPage.getContent().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());

        return new PageImpl<>(dtos, pageable, reportPage.getTotalElements());
    }

    @Override
    public ReportDto getReportById(Integer id) {
        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found with ID: " + id));
        return mapToDto(report);
    }

    @Override
    public ReportDto submitReport(Integer citizenId, ReportRequest request, byte[] imageBytes, String originalFilename) throws IOException {
        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new ResourceNotFoundException("Citizen not found with ID: " + citizenId));

        Ward ward = wardRepository.findById(request.getWardId())
                .orElseThrow(() -> new ResourceNotFoundException("Ward not found with ID: " + request.getWardId()));

        // Save original image to disk
        File uploadFolder = new File(uploadDir + "/reports");
        if (!uploadFolder.exists()) {
            uploadFolder.mkdirs();
        }

        String savedFilename = System.currentTimeMillis() + "_" + originalFilename.replaceAll("\\s+", "_");
        File destFile = new File(uploadFolder, savedFilename);
        try (FileOutputStream fos = new FileOutputStream(destFile)) {
            fos.write(imageBytes);
        }

        String relativeImagePath = "/uploads/reports/" + savedFilename;

        // Run Computer Vision Analysis
        DetectionResponse cvResponse = detectionService.analyzeImage(imageBytes, savedFilename);

        Severity severity = cvResponse.isDetected() ? Severity.valueOf(cvResponse.getSeverity()) : Severity.MINOR;
        Integer score = cvResponse.isDetected() ? cvResponse.getSeverityScore() : 10; // Default minor score

        InputMethod method = InputMethod.CAPTURE;
        if (request.getInputMethod() != null) {
            try {
                method = InputMethod.valueOf(request.getInputMethod().toUpperCase());
            } catch (Exception e) {
                // ignore
            }
        }

        // Spatial duplicate checking (15 meters radius)
        boolean isDuplicate = false;
        String duplicateGroupId = null;
        double duplicateThresholdMeters = 15.0;

        List<Report> activeReports = reportRepository.findByStatusNot(ReportStatus.CLOSED);
        for (Report activeReport : activeReports) {
            if (activeReport.getLatitude() != null && activeReport.getLongitude() != null &&
                    request.getLatitude() != null && request.getLongitude() != null) {
                double dist = calculateHaversineDistance(
                        activeReport.getLatitude(), activeReport.getLongitude(),
                        request.getLatitude(), request.getLongitude()
                );
                if (dist <= duplicateThresholdMeters) {
                    isDuplicate = true;
                    duplicateGroupId = activeReport.getDuplicateGroupId() != null ? 
                                       activeReport.getDuplicateGroupId() : 
                                       "cluster_" + activeReport.getReportId();
                    break;
                }
            }
        }

        Report report = Report.builder()
                .citizen(citizen)
                .imagePath(relativeImagePath)
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .streetName(request.getStreetName())
                .ward(ward)
                .severity(severity)
                .severityScore(score)
                .status(ReportStatus.REPORTED)
                .description(request.getDescription())
                .inputMethod(method)
                .isDuplicate(isDuplicate)
                .duplicateGroupId(duplicateGroupId)
                .build();

        Report savedReport = reportRepository.save(report);

        // Save Detection Results if detected
        if (cvResponse.isDetected()) {
            Map<String, Integer> bbox = cvResponse.getBoundingBox();
            Detection detection = Detection.builder()
                    .report(savedReport)
                    .contourArea(cvResponse.getContourArea())
                    .edgeDensity(cvResponse.getEdgeDensity())
                    .confidence(cvResponse.getConfidence())
                    .detected(true)
                    .boundingBoxX(bbox != null && bbox.get("x") != null ? bbox.get("x") : 0)
                    .boundingBoxY(bbox != null && bbox.get("y") != null ? bbox.get("y") : 0)
                    .boundingBoxW(bbox != null && bbox.get("w") != null ? bbox.get("w") : 0)
                    .boundingBoxH(bbox != null && bbox.get("h") != null ? bbox.get("h") : 0)
                    .build();
            detectionRepository.save(detection);

            // Award points to citizen
            int rewardPoints = 10; // minor
            if (severity == Severity.MODERATE) {
                rewardPoints = 20;
            } else if (severity == Severity.CRITICAL) {
                rewardPoints = 30;
            }

            citizen.setPoints(citizen.getPoints() + rewardPoints);
            userRepository.save(citizen);

            Reward reward = Reward.builder()
                    .user(citizen)
                    .pointsEarned(rewardPoints)
                    .reason("Reported a " + severity.name() + " severity pothole")
                    .report(savedReport)
                    .build();
            rewardRepository.save(reward);

            // Handle CRITICAL: Generate formal complaint & dispatch email
            if (severity == Severity.CRITICAL) {
                try {
                    String pdfPath = pdfGenerationService.generateComplaintPdf(savedReport);

                    Complaint complaint = Complaint.builder()
                            .report(savedReport)
                            .sentToEmail(ward.getAdminEmail())
                            .pdfPath("/uploads/complaints/" + new File(pdfPath).getName())
                            .deliveryStatus(DeliveryStatus.PENDING)
                            .build();

                    Complaint savedComplaint = complaintRepository.save(complaint);

                    // Send email asynchronously/try-catch
                    try {
                        String emailSubject = "URGENT: Critical Road Hazard Reported at " + savedReport.getStreetName();
                        String emailBody = String.format(
                                "<html><body>" +
                                "<h2>SmartRoad System Alert</h2>" +
                                "<p>Dear Ward Officer,</p>" +
                                "<p>A <strong>CRITICAL</strong> pothole has been detected by AI analysis on <strong>%s</strong> in your ward (<strong>%s</strong>).</p>" +
                                "<p>The issue requires immediate attention to prevent vehicle damage and accidents.</p>" +
                                "<p><strong>GPS Coordinates:</strong> %.6f, %.6f</p>" +
                                "<p>Please view the attached official complaint PDF for complete details.</p>" +
                                "<br/><p>Best regards,<br/>SmartRoad Automated Dispatch System</p>" +
                                "</body></html>",
                                savedReport.getStreetName(), ward.getWardName(), savedReport.getLatitude(), savedReport.getLongitude()
                        );

                        emailService.sendComplaintEmail(ward.getAdminEmail(), emailSubject, emailBody, pdfPath);
                        savedComplaint.setDeliveryStatus(DeliveryStatus.SENT);
                    } catch (Exception mailEx) {
                        log.error("Failed to deliver complaint email: {}", mailEx.getMessage());
                        savedComplaint.setDeliveryStatus(DeliveryStatus.FAILED);
                    }
                    complaintRepository.save(savedComplaint);
                } catch (Exception pdfEx) {
                    log.error("Failed to generate PDF complaint report: {}", pdfEx.getMessage());
                }
            }
        }

        ReportDto dto = mapToDto(savedReport);
        
        // Broadcast updates via WebSocket
        try {
            messagingTemplate.convertAndSend("/topic/reports", dto);
        } catch (Exception wsEx) {
            log.error("Failed to send WebSocket update: {}", wsEx.getMessage());
        }

        return dto;
    }

    @Override
    public ReportDto updateStatus(Integer reportId, String statusName, byte[] afterImageBytes, String originalFilename) throws IOException {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found with ID: " + reportId));

        ReportStatus newStatus;
        try {
            newStatus = ReportStatus.valueOf(statusName.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status value: " + statusName);
        }

        report.setStatus(newStatus);

        if (newStatus == ReportStatus.REPAIRED) {
            report.setRepairedAt(LocalDateTime.now());
            
            // Save after image proof
            if (afterImageBytes != null && afterImageBytes.length > 0 && originalFilename != null) {
                // 1. Run AI inference on afterImageBytes first to ensure no potholes are present
                String savedFilename = "repaired_" + System.currentTimeMillis() + "_" + originalFilename.replaceAll("\\s+", "_");
                DetectionResponse afterDetection = detectionService.analyzeImage(afterImageBytes, savedFilename);
                if (afterDetection.isDetected()) {
                    throw new BadRequestException("Verification failed: AI detection engine still detected active hazards in the repaired proof. Please ensure the repair is complete.");
                }

                File uploadFolder = new File(uploadDir + "/reports");
                if (!uploadFolder.exists()) {
                    uploadFolder.mkdirs();
                }

                File destFile = new File(uploadFolder, savedFilename);
                try (FileOutputStream fos = new FileOutputStream(destFile)) {
                    fos.write(afterImageBytes);
                }

                // 2. SSIM Check between before and after image to prevent spoofing
                if (report.getImagePath() != null) {
                    try {
                        String beforeFilename = new File(report.getImagePath()).getName();
                        File beforeFile = new File(uploadFolder, beforeFilename);
                        if (beforeFile.exists()) {
                            BufferedImage imgBefore = ImageIO.read(beforeFile);
                            BufferedImage imgAfter = ImageIO.read(destFile);
                            if (imgBefore != null && imgAfter != null) {
                                BufferedImage grayBefore = toGrayscale(imgBefore);
                                BufferedImage grayAfter = toGrayscale(imgAfter);
                                if (grayBefore.getWidth() != grayAfter.getWidth() || grayBefore.getHeight() != grayAfter.getHeight()) {
                                    grayAfter = resizeImage(grayAfter, grayBefore.getWidth(), grayBefore.getHeight());
                                }
                                double ssim = calculateSsimGrayscale(grayBefore, grayAfter);
                                log.info("SSIM comparison score for report #{}: {}", report.getReportId(), ssim);
                                if (ssim < 0.45) {
                                    // Clean up saved file
                                    try { destFile.delete(); } catch(Exception e) {}
                                    throw new BadRequestException("Verification failed: Environmental similarity score is too low (" + String.format("%.4f", ssim) + "). The uploaded 'after' proof image does not match the scene of the original 'before' image.");
                                }
                            }
                        }
                    } catch (IOException e) {
                        log.warn("SSIM calculation failed due to error: {}. Skipping environmental alignment check.", e.getMessage());
                    }
                }

                report.setAfterImagePath("/uploads/reports/" + savedFilename);
            }

            // Award completion points to Assigned Worker
            User worker = report.getAssignedWorker();
            if (worker != null) {
                worker.setPoints(worker.getPoints() + 50); // 50 points per repair completed
                userRepository.save(worker);

                Reward reward = Reward.builder()
                        .user(worker)
                        .pointsEarned(50)
                        .reason("Completed repair work for Report #" + report.getReportId())
                        .report(report)
                        .build();
                rewardRepository.save(reward);
            }
        }

        Report updatedReport = reportRepository.save(report);
        ReportDto dto = mapToDto(updatedReport);

        // Broadcast updates via WebSocket
        try {
            messagingTemplate.convertAndSend("/topic/reports", dto);
        } catch (Exception wsEx) {
            log.error("Failed to send WebSocket status update: {}", wsEx.getMessage());
        }

        return dto;
    }

    @Override
    public ReportDto assignWorker(Integer reportId, Integer workerId) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found with ID: " + reportId));

        User worker = userRepository.findById(workerId)
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found with ID: " + workerId));

        if (worker.getRole() != Role.WORKER) {
            throw new BadRequestException("Selected user is not a registered field worker.");
        }

        report.setAssignedWorker(worker);
        report.setStatus(ReportStatus.ASSIGNED);

        Report updatedReport = reportRepository.save(report);
        ReportDto dto = mapToDto(updatedReport);

        // Broadcast updates via WebSocket
        try {
            messagingTemplate.convertAndSend("/topic/reports", dto);
        } catch (Exception wsEx) {
            log.error("Failed to send WebSocket worker assignment update: {}", wsEx.getMessage());
        }

        return dto;
    }

    @Override
    public byte[] exportReportsCsv(String severity, String status, Integer wardId) {
        Specification<Report> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(severity)) {
                predicates.add(cb.equal(root.get("severity"), Severity.valueOf(severity.toUpperCase())));
            }
            if (StringUtils.hasText(status)) {
                predicates.add(cb.equal(root.get("status"), ReportStatus.valueOf(status.toUpperCase())));
            }
            if (wardId != null) {
                predicates.add(cb.equal(root.get("ward").get("wardId"), wardId));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        List<Report> reports = reportRepository.findAll(spec);
        StringBuilder sb = new StringBuilder();
        sb.append("Report ID,Citizen,Street Name,Ward,Severity,Severity Score,Status,Assigned Worker,Created At,Repaired At\n");

        DateTimeFormatter format = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
        for (Report r : reports) {
            sb.append(r.getReportId()).append(",")
              .append(escapeCsv(r.getCitizen() != null ? r.getCitizen().getName() : "Anonymous")).append(",")
              .append(escapeCsv(r.getStreetName() != null ? r.getStreetName() : "N/A")).append(",")
              .append(escapeCsv(r.getWard() != null ? r.getWard().getWardName() : "N/A")).append(",")
              .append(r.getSeverity().name()).append(",")
              .append(r.getSeverityScore()).append(",")
              .append(r.getStatus().name()).append(",")
              .append(escapeCsv(r.getAssignedWorker() != null ? r.getAssignedWorker().getName() : "None")).append(",")
              .append(r.getCreatedAt().format(format)).append(",")
              .append(r.getRepairedAt() != null ? r.getRepairedAt().format(format) : "N/A").append("\n");
        }

        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public List<ReportDto> getRecentReports(int limit) {
        Pageable limitPageable = PageRequest.of(0, limit);
        // Find recent reports that are NOT closed
        return reportRepository.findByStatusNotOrderByCreatedAtDesc(ReportStatus.CLOSED, limitPageable)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private String escapeCsv(String val) {
        if (val == null) return "";
        if (val.contains(",") || val.contains("\"") || val.contains("\n")) {
            return "\"" + val.replace("\"", "\"\"") + "\"";
        }
        return val;
    }

    private ReportDto mapToDto(Report report) {
        return ReportDto.builder()
                .reportId(report.getReportId())
                .citizenId(report.getCitizen() != null ? report.getCitizen().getUserId() : null)
                .citizenName(report.getCitizen() != null ? report.getCitizen().getName() : "Anonymous")
                .imagePath(report.getImagePath())
                .afterImagePath(report.getAfterImagePath())
                .latitude(report.getLatitude())
                .longitude(report.getLongitude())
                .streetName(report.getStreetName())
                .wardId(report.getWard() != null ? report.getWard().getWardId() : null)
                .wardName(report.getWard() != null ? report.getWard().getWardName() : "N/A")
                .severity(report.getSeverity() != null ? report.getSeverity().name() : "N/A")
                .severityScore(report.getSeverityScore())
                .status(report.getStatus().name())
                .assignedWorkerId(report.getAssignedWorker() != null ? report.getAssignedWorker().getUserId() : null)
                .workerName(report.getAssignedWorker() != null ? report.getAssignedWorker().getName() : "Unassigned")
                .description(report.getDescription())
                .inputMethod(report.getInputMethod() != null ? report.getInputMethod().name() : "CAPTURE")
                .createdAt(report.getCreatedAt())
                .repairedAt(report.getRepairedAt())
                .isDuplicate(report.getIsDuplicate())
                .duplicateGroupId(report.getDuplicateGroupId())
                .build();
    }

    private double calculateHaversineDistance(double lat1, double lon1, double lat2, double lon2) {
        double earthRadius = 6371000; // in meters
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                   Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                   Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return earthRadius * c;
    }

    private BufferedImage toGrayscale(BufferedImage src) {
        BufferedImage gray = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = gray.createGraphics();
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return gray;
    }

    private BufferedImage resizeImage(BufferedImage src, int width, int height) {
        BufferedImage resized = new BufferedImage(width, height, src.getType());
        Graphics2D g = resized.createGraphics();
        g.drawImage(src, 0, 0, width, height, null);
        g.dispose();
        return resized;
    }

    private double calculateSsimGrayscale(BufferedImage img1, BufferedImage img2) {
        int w = img1.getWidth();
        int h = img1.getHeight();
        
        double C1 = 6.5025;
        double C2 = 58.5225;
        
        double sum1 = 0, sum2 = 0;
        int totalPixels = w * h;
        
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                sum1 += (img1.getRaster().getSample(x, y, 0));
                sum2 += (img2.getRaster().getSample(x, y, 0));
            }
        }
        
        double mu1 = sum1 / totalPixels;
        double mu2 = sum2 / totalPixels;
        
        double var1 = 0, var2 = 0, covar = 0;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                double val1 = img1.getRaster().getSample(x, y, 0);
                double val2 = img2.getRaster().getSample(x, y, 0);
                
                var1 += (val1 - mu1) * (val1 - mu1);
                var2 += (val2 - mu2) * (val2 - mu2);
                covar += (val1 - mu1) * (val2 - mu2);
            }
        }
        
        double sigma1_sq = var1 / (totalPixels - 1);
        double sigma2_sq = var2 / (totalPixels - 1);
        double sigma12 = covar / (totalPixels - 1);
        
        double numerator = (2 * mu1 * mu2 + C1) * (2 * sigma12 + C2);
        double denominator = (mu1 * mu1 + mu2 * mu2 + C1) * (sigma1_sq + sigma2_sq + C2);
        
        return numerator / denominator;
    }
}
