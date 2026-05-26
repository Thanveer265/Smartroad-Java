package com.smartroad.service;

public interface EmailService {
    void sendComplaintEmail(String toEmail, String subject, String body, String attachmentPath);
}
