package com.serveease.backend.dto.provider;

import java.util.List;

public class ProviderScheduleResponse {

    private final boolean configured;
    private final Integer slotIntervalMinutes;
    private final List<DailyAvailabilityDto> days;

    public ProviderScheduleResponse(
            boolean configured,
            Integer slotIntervalMinutes,
            List<DailyAvailabilityDto> days) {
        this.configured = configured;
        this.slotIntervalMinutes = slotIntervalMinutes;
        this.days = days;
    }

    public boolean isConfigured() {
        return configured;
    }

    public Integer getSlotIntervalMinutes() {
        return slotIntervalMinutes;
    }

    public List<DailyAvailabilityDto> getDays() {
        return days;
    }
}
