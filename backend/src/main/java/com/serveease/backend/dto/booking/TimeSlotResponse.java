package com.serveease.backend.dto.booking;

import java.time.LocalDateTime;

public class TimeSlotResponse {

    private final LocalDateTime startTime;
    private final LocalDateTime endTime;

    public TimeSlotResponse(LocalDateTime startTime, LocalDateTime endTime) {
        this.startTime = startTime;
        this.endTime = endTime;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public LocalDateTime getEndTime() {
        return endTime;
    }
}
