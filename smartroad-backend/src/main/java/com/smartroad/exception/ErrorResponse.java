package com.smartroad.exception;

import lombok.*;
import java.time.LocalDateTime;

/**
 * Standardized error response DTO for consistent API error formatting.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ErrorResponse {
    private LocalDateTime timestamp;
    private int status;
    private String message;
    private String path;
}
