package com.smartroad.service;

import com.smartroad.dto.DetectionResponse;

public interface DetectionService {
    DetectionResponse analyzeImage(byte[] imageBytes, String filename);
}
