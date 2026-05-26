package com.smartroad.dto;

import lombok.*;

/**
 * Authentication response DTO returned after successful login/registration.
 * Conforms to frontend expectations containing token and nested user object.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private UserResponse user;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserResponse {
        private Integer id;
        private String name;
        private String mobile;
        private String email;
        private String role;
        private String ward;
        private Integer points;
    }
}
