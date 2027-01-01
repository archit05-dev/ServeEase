package com.serveease.backend.dto.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PublicServiceResponse {

    private final Long id;
    private final String name;
    private final String category;
    private final String description;
    private final Integer durationMinutes;
    private final BigDecimal price;
    private final LocalDateTime createdAt;
    private final PublicProviderSummaryResponse provider;

    public PublicServiceResponse(
            Long id,
            String name,
            String category,
            String description,
            Integer durationMinutes,
            BigDecimal price,
            LocalDateTime createdAt,
            PublicProviderSummaryResponse provider) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.description = description;
        this.durationMinutes = durationMinutes;
        this.price = price;
        this.createdAt = createdAt;
        this.provider = provider;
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public PublicProviderSummaryResponse getProvider() {
        return provider;
    }
}
