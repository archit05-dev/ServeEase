package com.serveease.backend.dto.complaint;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ComplaintResponse {

    private final Long id;
    private final Long bookingId;
    private final String bookingStatus;
    private final LocalDateTime bookingStartTime;
    private final LocalDateTime bookingEndTime;
    private final BigDecimal bookingPrice;
    private final Long serviceId;
    private final String serviceName;
    private final Long customerId;
    private final String customerName;
    private final Long providerProfileId;
    private final String providerBusinessName;
    private final String category;
    private final String description;
    private final String status;
    private final String adminResponse;
    private final Long reviewedByAdminId;
    private final String reviewedByAdminName;
    private final LocalDateTime resolvedAt;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public ComplaintResponse(
            Long id,
            Long bookingId,
            String bookingStatus,
            LocalDateTime bookingStartTime,
            LocalDateTime bookingEndTime,
            BigDecimal bookingPrice,
            Long serviceId,
            String serviceName,
            Long customerId,
            String customerName,
            Long providerProfileId,
            String providerBusinessName,
            String category,
            String description,
            String status,
            String adminResponse,
            Long reviewedByAdminId,
            String reviewedByAdminName,
            LocalDateTime resolvedAt,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
        this.id = id;
        this.bookingId = bookingId;
        this.bookingStatus = bookingStatus;
        this.bookingStartTime = bookingStartTime;
        this.bookingEndTime = bookingEndTime;
        this.bookingPrice = bookingPrice;
        this.serviceId = serviceId;
        this.serviceName = serviceName;
        this.customerId = customerId;
        this.customerName = customerName;
        this.providerProfileId = providerProfileId;
        this.providerBusinessName = providerBusinessName;
        this.category = category;
        this.description = description;
        this.status = status;
        this.adminResponse = adminResponse;
        this.reviewedByAdminId = reviewedByAdminId;
        this.reviewedByAdminName = reviewedByAdminName;
        this.resolvedAt = resolvedAt;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getBookingId() {
        return bookingId;
    }

    public String getBookingStatus() {
        return bookingStatus;
    }

    public LocalDateTime getBookingStartTime() {
        return bookingStartTime;
    }

    public LocalDateTime getBookingEndTime() {
        return bookingEndTime;
    }

    public BigDecimal getBookingPrice() {
        return bookingPrice;
    }

    public Long getServiceId() {
        return serviceId;
    }

    public String getServiceName() {
        return serviceName;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public Long getProviderProfileId() {
        return providerProfileId;
    }

    public String getProviderBusinessName() {
        return providerBusinessName;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public String getStatus() {
        return status;
    }

    public String getAdminResponse() {
        return adminResponse;
    }

    public Long getReviewedByAdminId() {
        return reviewedByAdminId;
    }

    public String getReviewedByAdminName() {
        return reviewedByAdminName;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
