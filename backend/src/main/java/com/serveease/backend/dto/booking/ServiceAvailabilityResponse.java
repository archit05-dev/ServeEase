package com.serveease.backend.dto.booking;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public class ServiceAvailabilityResponse {

    private final Long serviceId;
    private final LocalDate date;
    private final Integer durationMinutes;
    private final Integer slotIntervalMinutes;
    private final boolean dayOff;
    private final LocalTime workingStart;
    private final LocalTime workingEnd;
    private final List<TimeSlotResponse> slots;

    public ServiceAvailabilityResponse(
            Long serviceId,
            LocalDate date,
            Integer durationMinutes,
            Integer slotIntervalMinutes,
            boolean dayOff,
            LocalTime workingStart,
            LocalTime workingEnd,
            List<TimeSlotResponse> slots) {
        this.serviceId = serviceId;
        this.date = date;
        this.durationMinutes = durationMinutes;
        this.slotIntervalMinutes = slotIntervalMinutes;
        this.dayOff = dayOff;
        this.workingStart = workingStart;
        this.workingEnd = workingEnd;
        this.slots = slots;
    }

    public Long getServiceId() {
        return serviceId;
    }

    public LocalDate getDate() {
        return date;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public Integer getSlotIntervalMinutes() {
        return slotIntervalMinutes;
    }

    public boolean isDayOff() {
        return dayOff;
    }

    public LocalTime getWorkingStart() {
        return workingStart;
    }

    public LocalTime getWorkingEnd() {
        return workingEnd;
    }

    public List<TimeSlotResponse> getSlots() {
        return slots;
    }
}
