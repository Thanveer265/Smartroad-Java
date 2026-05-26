package com.smartroad.controller;

import com.smartroad.dto.ComplaintDto;
import com.smartroad.model.Complaint;
import com.smartroad.repository.ComplaintRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintRepository complaintRepository;

    public ComplaintController(ComplaintRepository complaintRepository) {
        this.complaintRepository = complaintRepository;
    }

    @GetMapping
    public ResponseEntity<List<ComplaintDto>> getComplaints() {
        List<Complaint> complaints = complaintRepository.findAll();
        List<ComplaintDto> dtos = complaints.stream()
                .map(c -> ComplaintDto.builder()
                        .complaintId(c.getComplaintId())
                        .reportId(c.getReport().getReportId())
                        .streetName(c.getReport().getStreetName())
                        .severity(c.getReport().getSeverity().name())
                        .sentToEmail(c.getSentToEmail())
                        .pdfPath(c.getPdfPath())
                        .sentAt(c.getSentAt())
                        .deliveryStatus(c.getDeliveryStatus().name())
                        .build())
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }
}
