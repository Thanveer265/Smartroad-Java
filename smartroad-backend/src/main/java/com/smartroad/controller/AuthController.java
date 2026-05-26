package com.smartroad.controller;

import com.smartroad.dto.AuthResponse;
import com.smartroad.dto.LoginRequest;
import com.smartroad.dto.RegisterRequest;
import com.smartroad.model.User;
import com.smartroad.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse.UserResponse> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Integer)) {
            return ResponseEntity.status(401).build();
        }
        
        Integer userId = (Integer) auth.getPrincipal();
        User user = authService.getCurrentUser(userId);
        
        AuthResponse.UserResponse userResponse = AuthResponse.UserResponse.builder()
                .id(user.getUserId())
                .name(user.getName())
                .mobile(user.getMobile())
                .email(user.getEmail())
                .role(user.getRole().name())
                .ward(user.getWard() != null ? user.getWard().getWardName() : null)
                .points(user.getPoints())
                .build();
                
        return ResponseEntity.ok(userResponse);
    }
}
