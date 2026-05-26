package com.smartroad.dto;

import lombok.*;
import java.time.LocalDateTime;

/**
 * Complaint DTO with related report details for API responses.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ComplaintDto {
    private Integer complaintId;
    private Integer reportId;
    private String streetName;
    private String severity;
    private String sentToEmail;
    private String pdfPath;
    private LocalDateTime sentAt;
    private String deliveryStatus;
}
