package com.smartroad.service.impl;

import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.smartroad.model.Report;
import com.smartroad.service.PdfGenerationService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.awt.*;
import java.io.File;
import java.io.FileOutputStream;
import java.time.format.DateTimeFormatter;

@Service
@Slf4j
public class PdfGenerationServiceImpl implements PdfGenerationService {

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    @Override
    public String generateComplaintPdf(Report report) {
        // Ensure destination folder exists
        File destDir = new File(uploadDir + "/complaints");
        if (!destDir.exists()) {
            destDir.mkdirs();
        }

        String pdfFilename = "complaint_report_" + report.getReportId() + ".pdf";
        File pdfFile = new File(destDir, pdfFilename);

        Document document = new Document(PageSize.A4, 50, 50, 50, 50);
        try (FileOutputStream fos = new FileOutputStream(pdfFile)) {
            PdfWriter.getInstance(document, fos);
            document.open();

            // Fonts configuration
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, Color.decode("#0A0F2C"));
            Font subtitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Color.decode("#8B9AB0"));
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.BLACK);
            Font boldBodyFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.BLACK);
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, Color.WHITE);

            // Document Header
            Paragraph title = new Paragraph("SmartRoad Civic Complaint Report", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(4);
            document.add(title);

            Paragraph subtitle = new Paragraph("MUNICIPAL CIVIL ROAD INFRASTRUCTURE DEGRADATION NOTICE", subtitleFont);
            subtitle.setAlignment(Element.ALIGN_CENTER);
            subtitle.setSpacingAfter(20);
            document.add(subtitle);

            // Redline border style divider
            Paragraph separator = new Paragraph("______________________________________________________________________________", subtitleFont);
            separator.setAlignment(Element.ALIGN_CENTER);
            separator.setSpacingAfter(20);
            document.add(separator);

            // Metadata Table
            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.setSpacingBefore(10);
            table.setSpacingAfter(20);

            // Table Header Style Cell
            PdfPCell cell1 = new PdfPCell(new Paragraph("Report Identification Details", headerFont));
            cell1.setBackgroundColor(Color.decode("#0A0F2C"));
            cell1.setColspan(2);
            cell1.setPadding(8);
            cell1.setHorizontalAlignment(Element.ALIGN_LEFT);
            table.addCell(cell1);

            // Add fields
            addTableCell(table, "Report ID", "SR-2026-" + report.getReportId(), boldBodyFont, bodyFont);
            addTableCell(table, "Report Date", report.getCreatedAt().format(DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss")), boldBodyFont, bodyFont);
            addTableCell(table, "Location Street", report.getStreetName() != null ? report.getStreetName() : "N/A", boldBodyFont, bodyFont);
            addTableCell(table, "Municipal Ward", report.getWard() != null ? report.getWard().getWardName() : "N/A", boldBodyFont, bodyFont);
            addTableCell(table, "GPS Coordinates", String.format("%.6f, %.6f", report.getLatitude(), report.getLongitude()), boldBodyFont, bodyFont);
            addTableCell(table, "Severity Level", report.getSeverity() != null ? report.getSeverity().name() : "N/A", boldBodyFont, bodyFont);
            addTableCell(table, "Severity Score", report.getSeverityScore() != null ? report.getSeverityScore() + " / 100" : "N/A", boldBodyFont, bodyFont);
            addTableCell(table, "Submitting Citizen", report.getCitizen() != null ? report.getCitizen().getName() : "Anonymous", boldBodyFont, bodyFont);
            addTableCell(table, "Citizen Contact", report.getCitizen() != null ? report.getCitizen().getMobile() : "N/A", boldBodyFont, bodyFont);
            addTableCell(table, "Additional Details", report.getDescription() != null ? report.getDescription() : "No details provided.", boldBodyFont, bodyFont);

            document.add(table);

            // Embed Image
            String imageRelativePath = report.getImagePath();
            if (imageRelativePath != null) {
                // If it starts with "/" strip it
                if (imageRelativePath.startsWith("/")) {
                    imageRelativePath = imageRelativePath.substring(1);
                }
                
                // Construct the absolute path
                // Image might be under uploads folder, e.g. uploadDir + "/" + imageRelativePath
                // Check multiple possible locations
                File imgFile = new File(imageRelativePath);
                if (!imgFile.exists()) {
                    imgFile = new File(uploadDir, imageRelativePath);
                }
                if (!imgFile.exists()) {
                    imgFile = new File(uploadDir + "/detections", imageRelativePath.replace("uploads/", "").replace("detections/", ""));
                }

                if (imgFile.exists()) {
                    try {
                        Image img = Image.getInstance(imgFile.getAbsolutePath());
                        img.setAlignment(Element.ALIGN_CENTER);
                        img.scaleToFit(400, 300);
                        Paragraph imgHeader = new Paragraph("Incident Visual Verification", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Color.decode("#0A0F2C")));
                        imgHeader.setAlignment(Element.ALIGN_CENTER);
                        imgHeader.setSpacingAfter(10);
                        document.add(imgHeader);
                        document.add(img);
                    } catch (Exception e) {
                        log.error("Failed to embed image in PDF: {}", e.getMessage());
                        Paragraph errPara = new Paragraph("[Image Load Failure: Visual evidence unavailable in PDF log]", boldBodyFont);
                        errPara.setAlignment(Element.ALIGN_CENTER);
                        document.add(errPara);
                    }
                } else {
                    log.warn("Image file not found for PDF embed at: {}", imgFile.getAbsolutePath());
                }
            }

            // Footer
            Paragraph footer = new Paragraph("\n\n\n\nThis is an automated request sent by the SmartRoad Road Health Monitoring System.\nPlease dispatch maintenance teams to resolve this issue within 48 hours.", subtitleFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            document.add(footer);

            document.close();
            log.info("PDF generated successfully at: {}", pdfFile.getAbsolutePath());
            return pdfFile.getAbsolutePath();
        } catch (Exception e) {
            log.error("Error creating PDF: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to generate complaint PDF report.", e);
        }
    }

    private void addTableCell(PdfPTable table, String fieldName, String fieldValue, Font labelFont, Font valFont) {
        PdfPCell labelCell = new PdfPCell(new Paragraph(fieldName, labelFont));
        labelCell.setPadding(6);
        labelCell.setBackgroundColor(Color.decode("#F0F4FF"));
        table.addCell(labelCell);

        PdfPCell valCell = new PdfPCell(new Paragraph(fieldValue, valFont));
        valCell.setPadding(6);
        table.addCell(valCell);
    }
}
