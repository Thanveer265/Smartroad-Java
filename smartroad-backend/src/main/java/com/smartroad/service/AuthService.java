package com.smartroad.service;

import com.smartroad.dto.AuthResponse;
import com.smartroad.dto.LoginRequest;
import com.smartroad.dto.RegisterRequest;
import com.smartroad.model.User;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    User getCurrentUser(Integer userId);
}
