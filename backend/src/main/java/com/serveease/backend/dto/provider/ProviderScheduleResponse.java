package com.serveease.backend.dto.provider;

import java.util.List;

public class ProviderScheduleResponse {

    private final boolean configured;
    private final List<DailyAvailabilityDto> days;

    public ProviderScheduleResponse(boolean configured, List<DailyAvailabilityDto> days) {
        this.configured = configured;
        this.days = days;
    }

    public boolean isConfigured() {
        return configured;
    }

    public List<DailyAvailabilityDto> getDays() {
        return days;
    }
}
