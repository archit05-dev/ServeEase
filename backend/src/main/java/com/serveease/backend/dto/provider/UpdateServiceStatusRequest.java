package com.serveease.backend.dto.provider;

import jakarta.validation.constraints.NotNull;

public class UpdateServiceStatusRequest {

    @NotNull(message = "Active status is required")
    private Boolean active;

    public UpdateServiceStatusRequest() {
    }

    public UpdateServiceStatusRequest(Boolean active) {
        this.active = active;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
