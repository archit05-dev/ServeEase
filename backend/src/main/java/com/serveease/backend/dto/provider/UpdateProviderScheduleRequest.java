package com.serveease.backend.dto.provider;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class UpdateProviderScheduleRequest {

    @NotNull(message = "Schedule days are required")
    @Valid
    private List<DailyAvailabilityDto> days;

    public List<DailyAvailabilityDto> getDays() {
        return days;
    }

    public void setDays(List<DailyAvailabilityDto> days) {
        this.days = days;
    }
}
