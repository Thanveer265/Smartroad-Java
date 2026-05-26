package com.smartroad;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * SmartRoad Application - AI-Powered Pothole Detection and Road Management System.
 * <p>
 * This application provides a backend for detecting potholes using computer vision,
 * managing reports, tracking road health, and coordinating repair work.
 * </p>
 */
@SpringBootApplication
@EnableScheduling
public class SmartRoadApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartRoadApplication.class, args);
    }
}
