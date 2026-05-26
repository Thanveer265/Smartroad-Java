package com.smartroad.service;

import com.smartroad.model.Report;

public interface PdfGenerationService {
    String generateComplaintPdf(Report report);
}
