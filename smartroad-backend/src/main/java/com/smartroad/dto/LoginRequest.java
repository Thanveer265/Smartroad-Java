package com.smartroad.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

/**
 * Login request DTO containing mobile number and password.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "Mobile number is required")
    private String mobile;

    @NotBlank(message = "Password is required")
    private String password;
}
