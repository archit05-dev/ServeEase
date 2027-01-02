package com.serveease.backend.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AdminServiceResponse {

    private final Long id;
    private final String name;
    private final String category;
    private final String description;
    private final Integer durationMinutes;
    private final BigDecimal price;
    private final Boolean active;
    private final Long providerProfileId;
    private final String providerBusinessName;
    private final String providerApprovalStatus;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public AdminServiceResponse(
            Long id,
            String name,
            String category,
            String description,
            Integer durationMinutes,
            BigDecimal price,
            Boolean active,
            Long providerProfileId,
            String providerBusinessName,
            String providerApprovalStatus,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.description = description;
        this.durationMinutes = durationMinutes;
        this.price = price;
        this.active = active;
        this.providerProfileId = providerProfileId;
        this.providerBusinessName = providerBusinessName;
        this.providerApprovalStatus = providerApprovalStatus;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public Boolean getActive() {
        return active;
    }

    public Long getProviderProfileId() {
        return providerProfileId;
    }

    public String getProviderBusinessName() {
        return providerBusinessName;
    }

    public String getProviderApprovalStatus() {
        return providerApprovalStatus;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
