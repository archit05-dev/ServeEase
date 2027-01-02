package com.serveease.backend.dto.admin;

import java.time.LocalDateTime;

public class AdminProviderResponse {

    private final Long id;
    private final Long userId;
    private final String ownerName;
    private final String ownerEmail;
    private final String ownerPhone;
    private final String businessName;
    private final String description;
    private final String address;
    private final Integer slotIntervalMinutes;
    private final String approvalStatus;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public AdminProviderResponse(
            Long id,
            Long userId,
            String ownerName,
            String ownerEmail,
            String ownerPhone,
            String businessName,
            String description,
            String address,
            Integer slotIntervalMinutes,
            String approvalStatus,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.ownerName = ownerName;
        this.ownerEmail = ownerEmail;
        this.ownerPhone = ownerPhone;
        this.businessName = businessName;
        this.description = description;
        this.address = address;
        this.slotIntervalMinutes = slotIntervalMinutes;
        this.approvalStatus = approvalStatus;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getOwnerName() {
        return ownerName;
    }

    public String getOwnerEmail() {
        return ownerEmail;
    }

    public String getOwnerPhone() {
        return ownerPhone;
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

    public Integer getSlotIntervalMinutes() {
        return slotIntervalMinutes;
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
