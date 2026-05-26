package com.smartroad.service;

import com.smartroad.dto.ReportDto;
import com.smartroad.dto.ReportRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.io.IOException;
import java.util.List;

public interface ReportService {
    Page<ReportDto> getReports(String severity, String status, Integer wardId, 
                               String dateFrom, String dateTo, String search, Pageable pageable);
    
    ReportDto getReportById(Integer id);
    
    ReportDto submitReport(Integer citizenId, ReportRequest request, byte[] imageBytes, String originalFilename) throws IOException;
    
    ReportDto updateStatus(Integer reportId, String statusName, byte[] afterImageBytes, String originalFilename) throws IOException;
    
    ReportDto assignWorker(Integer reportId, Integer workerId);
    
    byte[] exportReportsCsv(String severity, String status, Integer wardId);
    
    List<ReportDto> getRecentReports(int limit);
}
