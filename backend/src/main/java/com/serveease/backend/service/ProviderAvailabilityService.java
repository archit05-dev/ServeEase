package com.serveease.backend.service;

import com.serveease.backend.dto.provider.DailyAvailabilityDto;
import com.serveease.backend.dto.provider.ProviderScheduleResponse;
import com.serveease.backend.dto.provider.UpdateProviderScheduleRequest;
import com.serveease.backend.entity.ProviderAvailability;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.repository.ProviderAvailabilityRepository;
import com.serveease.backend.repository.ProviderProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ProviderAvailabilityService {

    public static final int DEFAULT_SLOT_INTERVAL_MINUTES = 30;
    public static final int MIN_SLOT_INTERVAL_MINUTES = 5;
    public static final int MAX_SLOT_INTERVAL_MINUTES = 240;

    private final ProviderProfileService providerProfileService;
    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderAvailabilityRepository availabilityRepository;

    public ProviderAvailabilityService(
            ProviderProfileService providerProfileService,
            ProviderProfileRepository providerProfileRepository,
            ProviderAvailabilityRepository availabilityRepository) {
        this.providerProfileService = providerProfileService;
        this.providerProfileRepository = providerProfileRepository;
        this.availabilityRepository = availabilityRepository;
    }

    public static int resolveSlotInterval(ProviderProfile provider) {
        Integer interval = provider.getSlotIntervalMinutes();
        return (interval != null && interval >= MIN_SLOT_INTERVAL_MINUTES)
                ? interval
                : DEFAULT_SLOT_INTERVAL_MINUTES;
    }

    @Transactional(readOnly = true)
    public ProviderScheduleResponse getSchedule(String authenticatedEmail) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        List<ProviderAvailability> rows =
                availabilityRepository.findByProviderProfile_Id(provider.getId());

        int slotInterval = resolveSlotInterval(provider);

        if (rows.isEmpty()) {
            return new ProviderScheduleResponse(false, slotInterval, List.of());
        }

        List<DailyAvailabilityDto> days = rows.stream()
                .sorted(Comparator.comparingInt(row -> row.getDayOfWeek().getValue()))
                .map(this::toDto)
                .toList();

        return new ProviderScheduleResponse(true, slotInterval, days);
    }

    @Transactional
    public ProviderScheduleResponse updateSchedule(
            String authenticatedEmail,
            UpdateProviderScheduleRequest request) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        // Validate the entire 7-day schedule and slot interval before any database writes.
        Map<DayOfWeek, DailyAvailabilityDto> validatedDays =
                validateFullSchedule(request);

        Integer requestedInterval = request.getSlotIntervalMinutes();
        int targetInterval = requestedInterval != null
                ? validateSlotInterval(requestedInterval)
                : resolveSlotInterval(provider);

        if (requestedInterval != null
                || provider.getSlotIntervalMinutes() == null) {
            provider.setSlotIntervalMinutes(targetInterval);
            providerProfileRepository.saveAndFlush(provider);
        }

        List<ProviderAvailability> existingRows =
                availabilityRepository.findByProviderProfile_Id(provider.getId());
        Map<DayOfWeek, ProviderAvailability> existingByDay =
                new EnumMap<>(DayOfWeek.class);
        for (ProviderAvailability row : existingRows) {
            existingByDay.put(row.getDayOfWeek(), row);
        }

        List<ProviderAvailability> toSave = new ArrayList<>(7);
        for (DayOfWeek day : DayOfWeek.values()) {
            DailyAvailabilityDto input = validatedDays.get(day);
            boolean isDayOff = Boolean.TRUE.equals(input.getDayOff());
            LocalTime startTime = isDayOff ? null : input.getStartTime();
            LocalTime endTime = isDayOff ? null : input.getEndTime();

            ProviderAvailability entity = existingByDay.get(day);
            if (entity == null) {
                entity = new ProviderAvailability(
                        provider,
                        day,
                        startTime,
                        endTime,
                        isDayOff
                );
            } else {
                entity.setStartTime(startTime);
                entity.setEndTime(endTime);
                entity.setDayOff(isDayOff);
            }

            toSave.add(entity);
        }

        List<ProviderAvailability> saved = availabilityRepository.saveAll(toSave);

        List<DailyAvailabilityDto> responseDays = saved.stream()
                .sorted(Comparator.comparingInt(row -> row.getDayOfWeek().getValue()))
                .map(this::toDto)
                .toList();

        return new ProviderScheduleResponse(true, targetInterval, responseDays);
    }

    private int validateSlotInterval(Integer interval) {
        if (interval < MIN_SLOT_INTERVAL_MINUTES
                || interval > MAX_SLOT_INTERVAL_MINUTES) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Slot interval must be between "
                            + MIN_SLOT_INTERVAL_MINUTES + " and "
                            + MAX_SLOT_INTERVAL_MINUTES + " minutes"
            );
        }
        return interval;
    }

    private Map<DayOfWeek, DailyAvailabilityDto> validateFullSchedule(
            UpdateProviderScheduleRequest request) {
        if (request == null || request.getDays() == null || request.getDays().size() != 7) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Schedule must include all 7 days of the week (MONDAY through SUNDAY)"
            );
        }

        Set<DayOfWeek> seen = EnumSet.noneOf(DayOfWeek.class);
        Map<DayOfWeek, DailyAvailabilityDto> byDay = new EnumMap<>(DayOfWeek.class);

        for (DailyAvailabilityDto entry : request.getDays()) {
            if (entry == null || entry.getDayOfWeek() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Each schedule entry must specify a valid dayOfWeek"
                );
            }

            if (!seen.add(entry.getDayOfWeek())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate schedule entry for " + entry.getDayOfWeek()
                );
            }

            if (entry.getDayOff() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "dayOff flag is required for " + entry.getDayOfWeek()
                );
            }

            if (!entry.getDayOff()) {
                if (entry.getStartTime() == null || entry.getEndTime() == null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "startTime and endTime are required for working day " + entry.getDayOfWeek()
                    );
                }
                if (!entry.getEndTime().isAfter(entry.getStartTime())) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "endTime must be strictly after startTime for " + entry.getDayOfWeek()
                    );
                }
            }

            byDay.put(entry.getDayOfWeek(), entry);
        }

        if (seen.size() != 7) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Schedule must include every day from MONDAY through SUNDAY"
            );
        }

        return byDay;
    }

    private DailyAvailabilityDto toDto(ProviderAvailability entity) {
        return new DailyAvailabilityDto(
                entity.getDayOfWeek(),
                entity.getStartTime(),
                entity.getEndTime(),
                entity.getDayOff()
        );
    }
}
