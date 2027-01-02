package com.serveease.backend.dto.provider;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class UpdateProviderScheduleRequest {

    // Optional: preserves existing provider interval (or defaults to 30) when omitted.
    @Min(value = 5, message = "Slot interval must be at least 5 minutes")
    @Max(value = 240, message = "Slot interval must not exceed 240 minutes")
    private Integer slotIntervalMinutes;

    @NotNull(message = "Schedule days are required")
    @Valid
    private List<DailyAvailabilityDto> days;

    public Integer getSlotIntervalMinutes() {
        return slotIntervalMinutes;
    }

    public void setSlotIntervalMinutes(Integer slotIntervalMinutes) {
        this.slotIntervalMinutes = slotIntervalMinutes;
    }

    public List<DailyAvailabilityDto> getDays() {
        return days;
    }

    public void setDays(List<DailyAvailabilityDto> days) {
        this.days = days;
    }
}
