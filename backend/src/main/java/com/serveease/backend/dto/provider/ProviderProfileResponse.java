package com.serveease.backend.dto.provider;

import java.time.LocalDateTime;

public class ProviderProfileResponse {

    private final Long id;
    private final String businessName;
    private final String description;
    private final String address;
    private final String approvalStatus;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public ProviderProfileResponse(
            Long id,
            String businessName,
            String description,
            String address,
            String approvalStatus,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
        this.id = id;
        this.businessName = businessName;
        this.description = description;
        this.address = address;
        this.approvalStatus = approvalStatus;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public String getBusinessName() {
        return businessName;
    }

    public String getDescription() {
        return description;
    }

    public String getAddress() {
        return address;
    }

    public String getApprovalStatus() {
        return approvalStatus;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
