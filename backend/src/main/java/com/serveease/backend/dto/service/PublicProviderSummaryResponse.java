package com.serveease.backend.dto.service;

public class PublicProviderSummaryResponse {

    private final Long id;
    private final String businessName;
    private final String description;
    private final String address;

    public PublicProviderSummaryResponse(
            Long id,
            String businessName,
            String description,
            String address) {
        this.id = id;
        this.businessName = businessName;
        this.description = description;
        this.address = address;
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
}
