package com.smartroad.service.impl;

import com.smartroad.service.EmailService;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.File;

@Service
@Slf4j
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:smartroad.reports@gmail.com}")
    private String fromEmail;

    public EmailServiceImpl(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Override
    public void sendComplaintEmail(String toEmail, String subject, String body, String attachmentPath) {
        log.info("Preparing complaint email dispatch to: {}", toEmail);
        try {
            MimeMessage message = mailSender.createMimeMessage();
            
            // true flag indicates multipart message (for attachment)
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(body, true); // true indicates html message

            if (attachmentPath != null) {
                File attachmentFile = new File(attachmentPath);
                if (attachmentFile.exists()) {
                    FileSystemResource file = new FileSystemResource(attachmentFile);
                    helper.addAttachment(attachmentFile.getName(), file);
                } else {
                    log.warn("Attachment file not found at: {}", attachmentPath);
                }
            }

            mailSender.send(message);
            log.info("Complaint email successfully sent to: {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send complaint email to: {}. Error: {}", toEmail, e.getMessage());
            // Throw exception so the caller (ReportServiceImpl) knows it failed
            throw new RuntimeException("Email dispatch failed: " + e.getMessage(), e);
        }
    }
}
