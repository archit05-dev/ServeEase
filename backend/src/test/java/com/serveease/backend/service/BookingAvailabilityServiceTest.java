package com.serveease.backend.service;

import com.serveease.backend.dto.booking.ServiceAvailabilityResponse;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import com.serveease.backend.entity.ProviderAvailability;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.BookingRepository;
import com.serveease.backend.repository.ProviderAvailabilityRepository;
import com.serveease.backend.repository.ServiceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class BookingAvailabilityServiceTest {

    private static final ZoneId ZONE = ZoneId.of("UTC");
    // Monday 2027-01-04 08:00 UTC
    private static final Clock FIXED_CLOCK = Clock.fixed(
            Instant.parse("2027-01-04T08:00:00Z"), ZONE
    );
    private static final LocalDate MONDAY = LocalDate.of(2027, 1, 4);

    private ServiceRepository serviceRepository;
    private ProviderAvailabilityRepository availabilityRepository;
    private BookingRepository bookingRepository;
    private BookingAvailabilityService availabilityService;
    private ProviderProfile provider;
    private Service service;

    @BeforeEach
    void setUp() {
        serviceRepository = mock(ServiceRepository.class);
        availabilityRepository = mock(ProviderAvailabilityRepository.class);
        bookingRepository = mock(BookingRepository.class);
        availabilityService = new BookingAvailabilityService(
                serviceRepository,
                availabilityRepository,
                bookingRepository,
                FIXED_CLOCK
        );

        User provUser = new User("Ravi", "ravi@example.com", "9876543210", "pw", Role.PROVIDER);
        provider = new ProviderProfile(provUser);
        ReflectionTestUtils.setField(provider, "id", 10L);
        provider.setApprovalStatus(ApprovalStatus.APPROVED);
        provider.setSlotIntervalMinutes(45);

        service = new Service(
                provider, "Pipe Fix", ServiceCategory.PLUMBING, "Desc", 60, new BigDecimal("500.00"), true
        );
        ReflectionTestUtils.setField(service, "id", 1L);
    }

    @Test
    void generatesSlotsUsingProviderConfigured45MinuteIntervalAnd60MinuteDuration() {
        ProviderAvailability mondayHours = new ProviderAvailability(
                provider, DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(12, 0), false
        );
        when(serviceRepository.findPublicById(1L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.of(service));
        when(availabilityRepository.findByProviderProfile_IdAndDayOfWeek(10L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(mondayHours));
        when(bookingRepository.findOverlappingBookings(
                eq(10L),
                eq(BookingAvailabilityService.BLOCKING_STATUSES),
                any(),
                any()
        )).thenReturn(List.of());

        ServiceAvailabilityResponse response =
                availabilityService.getAvailableSlots(1L, MONDAY);

        assertFalse(response.isDayOff());
        assertEquals(45, response.getSlotIntervalMinutes());
        assertEquals(60, response.getDurationMinutes());
        // Working 09:00-12:00, interval 45m, duration 60m -> 09:00, 09:45, 10:30 (11:15+60m=12:15 exceeds 12:00)
        List<LocalTime> starts = response.getSlots().stream()
                .map(s -> s.getStartTime().toLocalTime())
                .toList();
        assertEquals(
                List.of(LocalTime.of(9, 0), LocalTime.of(9, 45), LocalTime.of(10, 30)),
                starts
        );
    }

    @Test
    void excludesOverlappingBlockingBookings() {
        ProviderAvailability mondayHours = new ProviderAvailability(
                provider, DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(12, 0), false
        );
        User customer = new User("Asha", "asha@example.com", "9876543211", "pw", Role.CUSTOMER);
        Booking existing = new Booking(
                customer,
                service,
                "Pipe Fix",
                60,
                new BigDecimal("500.00"),
                LocalDateTime.of(MONDAY, LocalTime.of(9, 45)),
                LocalDateTime.of(MONDAY, LocalTime.of(10, 45)),
                BookingStatus.ACCEPTED
        );

        when(serviceRepository.findPublicById(1L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.of(service));
        when(availabilityRepository.findByProviderProfile_IdAndDayOfWeek(10L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(mondayHours));
        when(bookingRepository.findOverlappingBookings(
                eq(10L),
                eq(BookingAvailabilityService.BLOCKING_STATUSES),
                any(),
                any()
        )).thenReturn(List.of(existing));

        ServiceAvailabilityResponse response =
                availabilityService.getAvailableSlots(1L, MONDAY);

        // 09:00-10:00, 09:45-10:45, and 10:30-11:30 all overlap 09:45-10:45 -> 0 slots remain
        assertTrue(response.getSlots().isEmpty());
    }

    @Test
    void returnsDayOffAndEmptySlotsWhenUnavailable() {
        ProviderAvailability offDay = new ProviderAvailability(
                provider, DayOfWeek.MONDAY, null, null, true
        );
        when(serviceRepository.findPublicById(1L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.of(service));
        when(availabilityRepository.findByProviderProfile_IdAndDayOfWeek(10L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(offDay));

        ServiceAvailabilityResponse response =
                availabilityService.getAvailableSlots(1L, MONDAY);

        assertTrue(response.isDayOff());
        assertTrue(response.getSlots().isEmpty());
    }

    @Test
    void rejectsPastDateAndMissingOrUnapprovedService() {
        when(serviceRepository.findPublicById(1L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.of(service));
        when(serviceRepository.findPublicById(99L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.empty());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.getAvailableSlots(1L, MONDAY.minusDays(1))
        ).getStatusCode());

        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> availabilityService.getAvailableSlots(99L, MONDAY)
        ).getStatusCode());
    }
}
