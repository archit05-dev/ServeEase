package com.serveease.backend.dto.auth;

import java.time.LocalDateTime;

public class UserProfileResponse {

    private final Long userId;
    private final String name;
    private final String email;
    private final String phone;
    private final String role;
    private final LocalDateTime createdAt;

    public UserProfileResponse(
            Long userId,
            String name,
            String email,
            String phone,
            String role,
            LocalDateTime createdAt) {
        this.userId = userId;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.createdAt = createdAt;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getRole() {
        return role;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
