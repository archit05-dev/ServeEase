package com.serveease.backend.dto.booking;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class BookingResponse {

    private final Long id;
    private final Long customerId;
    private final String customerName;
    private final Long serviceId;
    private final String serviceName;
    private final Long providerProfileId;
    private final String providerBusinessName;
    private final Integer durationMinutes;
    private final BigDecimal price;
    private final LocalDateTime startTime;
    private final LocalDateTime endTime;
    private final String status;
    private final String statusReason;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public BookingResponse(
            Long id,
            Long customerId,
            String customerName,
            Long serviceId,
            String serviceName,
            Long providerProfileId,
            String providerBusinessName,
            Integer durationMinutes,
            BigDecimal price,
            LocalDateTime startTime,
            LocalDateTime endTime,
            String status,
            String statusReason,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
        this.id = id;
        this.customerId = customerId;
        this.customerName = customerName;
        this.serviceId = serviceId;
        this.serviceName = serviceName;
        this.providerProfileId = providerProfileId;
        this.providerBusinessName = providerBusinessName;
        this.durationMinutes = durationMinutes;
        this.price = price;
        this.startTime = startTime;
        this.endTime = endTime;
        this.status = status;
        this.statusReason = statusReason;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public Long getServiceId() {
        return serviceId;
    }

    public String getServiceName() {
        return serviceName;
    }

    public Long getProviderProfileId() {
        return providerProfileId;
    }

    public String getProviderBusinessName() {
        return providerBusinessName;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public LocalDateTime getEndTime() {
        return endTime;
    }

    public String getStatus() {
        return status;
    }

    public String getStatusReason() {
        return statusReason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
