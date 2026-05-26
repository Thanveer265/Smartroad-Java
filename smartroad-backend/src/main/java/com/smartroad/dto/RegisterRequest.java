package com.smartroad.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

/**
 * Registration request DTO for creating new user accounts.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Mobile number is required")
    private String mobile;

    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    private String role;

    private Integer wardId;
}
