package com.serveease.backend.dto.booking;

import jakarta.validation.constraints.Size;

public class CancelBookingRequest {

    @Size(max = 1000, message = "Cancellation reason must not exceed 1000 characters")
    private String reason;

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
