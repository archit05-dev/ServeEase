package com.serveease.backend.service;

import com.serveease.backend.dto.booking.ServiceAvailabilityResponse;
import com.serveease.backend.dto.booking.TimeSlotResponse;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import com.serveease.backend.entity.ProviderAvailability;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Service;
import com.serveease.backend.repository.BookingRepository;
import com.serveease.backend.repository.ProviderAvailabilityRepository;
import com.serveease.backend.repository.ServiceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@org.springframework.stereotype.Service
public class BookingAvailabilityService {

    public static final Set<BookingStatus> BLOCKING_STATUSES = EnumSet.of(
            BookingStatus.REQUESTED,
            BookingStatus.ACCEPTED,
            BookingStatus.IN_PROGRESS
    );

    private final ServiceRepository serviceRepository;
    private final ProviderAvailabilityRepository availabilityRepository;
    private final BookingRepository bookingRepository;
    private final Clock clock;

    @Autowired
    public BookingAvailabilityService(
            ServiceRepository serviceRepository,
            ProviderAvailabilityRepository availabilityRepository,
            BookingRepository bookingRepository) {
        this(serviceRepository, availabilityRepository, bookingRepository, Clock.systemDefaultZone());
    }

    public BookingAvailabilityService(
            ServiceRepository serviceRepository,
            ProviderAvailabilityRepository availabilityRepository,
            BookingRepository bookingRepository,
            Clock clock) {
        this.serviceRepository = serviceRepository;
        this.availabilityRepository = availabilityRepository;
        this.bookingRepository = bookingRepository;
        this.clock = clock;
    }

    /**
     * Dynamically generates available slots for a service and date.
     * Never persists individual slot records.
     */
    @Transactional(readOnly = true)
    public ServiceAvailabilityResponse getAvailableSlots(Long serviceId, LocalDate date) {
        if (date == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking date is required"
            );
        }

        Service service = serviceRepository
                .findPublicById(serviceId, ApprovalStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service not found"
                ));

        LocalDateTime now = LocalDateTime.now(clock);
        if (date.isBefore(now.toLocalDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Bookings cannot be made for a past date"
            );
        }

        ProviderProfile provider = service.getProviderProfile();
        int intervalMinutes = ProviderAvailabilityService.resolveSlotInterval(provider);
        int durationMinutes = service.getDurationMinutes();

        Optional<ProviderAvailability> dayOpt = availabilityRepository
                .findByProviderProfile_IdAndDayOfWeek(provider.getId(), date.getDayOfWeek());

        if (dayOpt.isEmpty()
                || Boolean.TRUE.equals(dayOpt.get().getDayOff())
                || dayOpt.get().getStartTime() == null
                || dayOpt.get().getEndTime() == null) {
            return new ServiceAvailabilityResponse(
                    service.getId(),
                    date,
                    durationMinutes,
                    intervalMinutes,
                    true,
                    null,
                    null,
                    List.of()
            );
        }

        ProviderAvailability dayConfig = dayOpt.get();
        LocalTime workStart = dayConfig.getStartTime();
        LocalTime workEnd = dayConfig.getEndTime();
        LocalDateTime dayStartDateTime = LocalDateTime.of(date, workStart);
        LocalDateTime dayEndDateTime = LocalDateTime.of(date, workEnd);

        List<Booking> blockingBookings = bookingRepository.findOverlappingBookings(
                provider.getId(),
                BLOCKING_STATUSES,
                dayStartDateTime,
                dayEndDateTime
        );

        List<LocalTime> candidateStarts = generateCandidateStartTimes(
                workStart,
                workEnd,
                durationMinutes,
                intervalMinutes
        );

        List<TimeSlotResponse> availableSlots = new ArrayList<>();
        for (LocalTime candidateStart : candidateStarts) {
            LocalDateTime slotStart = LocalDateTime.of(date, candidateStart);
            LocalDateTime slotEnd = slotStart.plusMinutes(durationMinutes);

            if (!slotStart.isAfter(now)) {
                continue;
            }

            if (overlapsAny(blockingBookings, slotStart, slotEnd)) {
                continue;
            }

            availableSlots.add(new TimeSlotResponse(slotStart, slotEnd));
        }

        return new ServiceAvailabilityResponse(
                service.getId(),
                date,
                durationMinutes,
                intervalMinutes,
                false,
                workStart,
                workEnd,
                availableSlots
        );
    }

    /**
     * Single source of truth for generating start times from the provider's
     * configured slot interval and the service's duration.
     */
    public List<LocalTime> generateCandidateStartTimes(
            LocalTime workStart,
            LocalTime workEnd,
            int durationMinutes,
            int intervalMinutes) {
        List<LocalTime> starts = new ArrayList<>();

        if (workStart == null || workEnd == null
                || !workEnd.isAfter(workStart)
                || durationMinutes <= 0
                || intervalMinutes <= 0) {
            return starts;
        }

        LocalDate anchor = LocalDate.of(2000, 1, 1);
        LocalDateTime endBoundary = LocalDateTime.of(anchor, workEnd);
        LocalDateTime cursor = LocalDateTime.of(anchor, workStart);

        while (!cursor.plusMinutes(durationMinutes).isAfter(endBoundary)) {
            starts.add(cursor.toLocalTime());
            cursor = cursor.plusMinutes(intervalMinutes);
        }

        return starts;
    }

    /**
     * Shared validation used by BookingService to ensure the requested booking
     * fits within provider working hours, is in the future, and aligns strictly
     * with the provider's generated slot sequence.
     */
    public LocalDateTime validateRequestedSlot(
            ProviderProfile provider,
            Service service,
            LocalDate date,
            LocalTime requestedStart,
            LocalDateTime now) {
        if (date == null || requestedStart == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking date and start time are required"
            );
        }

        LocalDateTime startDateTime = LocalDateTime.of(date, requestedStart);
        if (!startDateTime.isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Bookings cannot be made in the past"
            );
        }

        Optional<ProviderAvailability> dayOpt = availabilityRepository
                .findByProviderProfile_IdAndDayOfWeek(provider.getId(), date.getDayOfWeek());

        if (dayOpt.isEmpty()
                || Boolean.TRUE.equals(dayOpt.get().getDayOff())
                || dayOpt.get().getStartTime() == null
                || dayOpt.get().getEndTime() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider is not available on " + date.getDayOfWeek()
            );
        }

        ProviderAvailability dayConfig = dayOpt.get();
        LocalTime workStart = dayConfig.getStartTime();
        LocalTime workEnd = dayConfig.getEndTime();
        int durationMinutes = service.getDurationMinutes();
        int intervalMinutes = ProviderAvailabilityService.resolveSlotInterval(provider);

        LocalDateTime endDateTime = startDateTime.plusMinutes(durationMinutes);
        LocalDateTime workStartDateTime = LocalDateTime.of(date, workStart);
        LocalDateTime workEndDateTime = LocalDateTime.of(date, workEnd);

        if (startDateTime.isBefore(workStartDateTime) || endDateTime.isAfter(workEndDateTime)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking must fit completely within provider working hours ("
                            + workStart + " - " + workEnd + ")"
            );
        }

        List<LocalTime> validStarts = generateCandidateStartTimes(
                workStart,
                workEnd,
                durationMinutes,
                intervalMinutes
        );

        if (!validStarts.contains(requestedStart)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected start time does not align with the provider's "
                            + intervalMinutes + "-minute slot schedule"
            );
        }

        return endDateTime;
    }

    private boolean overlapsAny(
            List<Booking> bookings,
            LocalDateTime slotStart,
            LocalDateTime slotEnd) {
        for (Booking existing : bookings) {
            if (existing.getStartTime().isBefore(slotEnd)
                    && existing.getEndTime().isAfter(slotStart)) {
                return true;
            }
        }
        return false;
    }
}
