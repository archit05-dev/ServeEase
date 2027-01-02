package com.serveease.backend.service;

import com.serveease.backend.dto.booking.BookingResponse;
import com.serveease.backend.dto.booking.CancelBookingRequest;
import com.serveease.backend.dto.booking.CreateBookingRequest;
import com.serveease.backend.dto.booking.UpdateBookingStatusRequest;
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
import com.serveease.backend.repository.ProviderProfileRepository;
import com.serveease.backend.repository.ServiceRepository;
import com.serveease.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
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

class BookingServiceTest {

    private static final Clock FIXED_CLOCK = Clock.fixed(
            Instant.parse("2027-01-04T08:00:00Z"), ZoneId.of("UTC")
    );
    private static final LocalDate MONDAY = LocalDate.of(2027, 1, 4);

    private BookingRepository bookingRepository;
    private ServiceRepository serviceRepository;
    private ProviderProfileRepository providerProfileRepository;
    private ProviderAvailabilityRepository availabilityRepository;
    private ProviderProfileService providerProfileService;
    private UserRepository userRepository;
    private BookingService bookingService;

    private User customer;
    private User otherCustomer;
    private User admin;
    private ProviderProfile provider;
    private ProviderProfile otherProvider;
    private Service service;

    @BeforeEach
    void setUp() {
        bookingRepository = mock(BookingRepository.class);
        serviceRepository = mock(ServiceRepository.class);
        providerProfileRepository = mock(ProviderProfileRepository.class);
        availabilityRepository = mock(ProviderAvailabilityRepository.class);
        providerProfileService = mock(ProviderProfileService.class);
        userRepository = mock(UserRepository.class);

        BookingAvailabilityService availabilityService = new BookingAvailabilityService(
                serviceRepository,
                availabilityRepository,
                bookingRepository,
                FIXED_CLOCK
        );

        bookingService = new BookingService(
                bookingRepository,
                serviceRepository,
                providerProfileRepository,
                providerProfileService,
                availabilityService,
                userRepository,
                FIXED_CLOCK
        );

        customer = new User("Asha", "asha@example.com", "9876543210", "pw", Role.CUSTOMER);
        ReflectionTestUtils.setField(customer, "id", 1L);

        otherCustomer = new User("Rohan", "rohan@example.com", "9876543211", "pw", Role.CUSTOMER);
        ReflectionTestUtils.setField(otherCustomer, "id", 2L);

        admin = new User("Admin", "admin@example.com", "9876543212", "pw", Role.ADMIN);
        ReflectionTestUtils.setField(admin, "id", 3L);

        User provUser = new User("Ravi", "ravi@example.com", "9876543213", "pw", Role.PROVIDER);
        provider = new ProviderProfile(provUser);
        ReflectionTestUtils.setField(provider, "id", 10L);
        provider.setBusinessName("ClearFlow");
        provider.setApprovalStatus(ApprovalStatus.APPROVED);
        provider.setSlotIntervalMinutes(45);

        User otherProvUser = new User("Meera", "meera@example.com", "9876543214", "pw", Role.PROVIDER);
        otherProvider = new ProviderProfile(otherProvUser);
        ReflectionTestUtils.setField(otherProvider, "id", 20L);
        otherProvider.setApprovalStatus(ApprovalStatus.APPROVED);

        service = new Service(
                provider, "Pipe Fix", ServiceCategory.PLUMBING, "Desc", 60, new BigDecimal("599.00"), true
        );
        ReflectionTestUtils.setField(service, "id", 100L);

        ProviderAvailability mondayHours = new ProviderAvailability(
                provider, DayOfWeek.MONDAY, LocalTime.of(9, 0), LocalTime.of(17, 0), false
        );

        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(customer));
        when(userRepository.findByEmail("rohan@example.com")).thenReturn(Optional.of(otherCustomer));
        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(providerProfileService.getAuthenticatedProvider("ravi@example.com")).thenReturn(provider);
        when(providerProfileService.getAuthenticatedProvider("meera@example.com")).thenReturn(otherProvider);
        when(serviceRepository.findPublicById(100L, ApprovalStatus.APPROVED)).thenReturn(Optional.of(service));
        when(providerProfileRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(provider));
        when(availabilityRepository.findByProviderProfile_IdAndDayOfWeek(10L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(mondayHours));
        when(bookingRepository.saveAndFlush(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            if (b.getId() == null) {
                ReflectionTestUtils.setField(b, "id", 500L);
            }
            return b;
        });
    }

    @Test
    void createBookingLocksProviderBeforeOverlapCheckAndSnapshotsServiceDetails() {
        when(bookingRepository.findOverlappingBookings(
                eq(10L), eq(BookingAvailabilityService.BLOCKING_STATUSES), any(), any()
        )).thenReturn(List.of());

        CreateBookingRequest req = new CreateBookingRequest();
        req.setServiceId(100L);
        req.setDate(MONDAY);
        req.setStartTime(LocalTime.of(9, 45)); // aligned with 45-min interval starting 09:00

        BookingResponse response = bookingService.createBooking("asha@example.com", req);

        // Verify pessimistic lock acquired STRICTLY before overlap check
        InOrder inOrder = inOrder(providerProfileRepository, bookingRepository);
        inOrder.verify(providerProfileRepository).findByIdForUpdate(10L);
        inOrder.verify(bookingRepository).findOverlappingBookings(
                eq(10L), eq(BookingAvailabilityService.BLOCKING_STATUSES), any(), any()
        );
        inOrder.verify(bookingRepository).saveAndFlush(any(Booking.class));

        assertEquals(500L, response.getId());
        assertEquals("Pipe Fix", response.getServiceName());
        assertEquals(60, response.getDurationMinutes());
        assertEquals(new BigDecimal("599.00"), response.getPrice());
        assertEquals(LocalDateTime.of(MONDAY, LocalTime.of(10, 45)), response.getEndTime());
        assertEquals("REQUESTED", response.getStatus());
    }

    @Test
    void createBookingRejectsUnalignedStartTimeAndOverlap() {
        CreateBookingRequest unaligned = new CreateBookingRequest();
        unaligned.setServiceId(100L);
        unaligned.setDate(MONDAY);
        unaligned.setStartTime(LocalTime.of(9, 30)); // NOT in 09:00, 09:45, 10:30...

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.createBooking("asha@example.com", unaligned)
        ).getStatusCode());

        Booking existing = new Booking(
                otherCustomer, service, "Pipe Fix", 60, new BigDecimal("599.00"),
                LocalDateTime.of(MONDAY, LocalTime.of(9, 45)),
                LocalDateTime.of(MONDAY, LocalTime.of(10, 45)),
                BookingStatus.REQUESTED
        );
        when(bookingRepository.findOverlappingBookings(
                eq(10L), eq(BookingAvailabilityService.BLOCKING_STATUSES), any(), any()
        )).thenReturn(List.of(existing));

        CreateBookingRequest overlapping = new CreateBookingRequest();
        overlapping.setServiceId(100L);
        overlapping.setDate(MONDAY);
        overlapping.setStartTime(LocalTime.of(9, 45));

        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.createBooking("asha@example.com", overlapping)
        ).getStatusCode());
    }

    @Test
    void customerCancellationAllowsRequestedAndAcceptedOnly() {
        Booking reqBooking = buildBooking(1L, customer, BookingStatus.REQUESTED);
        Booking inpBooking = buildBooking(2L, customer, BookingStatus.IN_PROGRESS);
        when(bookingRepository.findByIdWithDetails(1L)).thenReturn(Optional.of(reqBooking));
        when(bookingRepository.findByIdWithDetails(2L)).thenReturn(Optional.of(inpBooking));

        CancelBookingRequest cancelReq = new CancelBookingRequest();
        cancelReq.setReason("Changed plans");
        BookingResponse cancelled = bookingService.cancelBookingByCustomer("asha@example.com", 1L, cancelReq);
        assertEquals("CANCELLED", cancelled.getStatus());
        assertEquals("Changed plans", cancelled.getStatusReason());

        // Other customer forbidden
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.cancelBookingByCustomer("rohan@example.com", 1L, null)
        ).getStatusCode());

        // IN_PROGRESS cannot be cancelled
        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.cancelBookingByCustomer("asha@example.com", 2L, null)
        ).getStatusCode());
    }

    @Test
    void providerTransitionsEnforceMatrixReasonsAndOwnership() {
        Booking b = buildBooking(10L, customer, BookingStatus.REQUESTED);
        when(bookingRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(b));

        // Cross-provider forbidden
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.updateBookingStatusByProvider(
                        "meera@example.com", 10L, new UpdateBookingStatusRequest(BookingStatus.ACCEPTED, null)
                )
        ).getStatusCode());

        // Invalid direct transition REQUESTED -> COMPLETED
        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.updateBookingStatusByProvider(
                        "ravi@example.com", 10L, new UpdateBookingStatusRequest(BookingStatus.COMPLETED, null)
                )
        ).getStatusCode());

        // Valid chain: REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED
        assertEquals("ACCEPTED", bookingService.updateBookingStatusByProvider(
                "ravi@example.com", 10L, new UpdateBookingStatusRequest(BookingStatus.ACCEPTED, null)
        ).getStatus());
        assertEquals("IN_PROGRESS", bookingService.updateBookingStatusByProvider(
                "ravi@example.com", 10L, new UpdateBookingStatusRequest(BookingStatus.IN_PROGRESS, null)
        ).getStatus());
        assertEquals("COMPLETED", bookingService.updateBookingStatusByProvider(
                "ravi@example.com", 10L, new UpdateBookingStatusRequest(BookingStatus.COMPLETED, null)
        ).getStatus());

        // Reject requires reason
        Booking b2 = buildBooking(11L, customer, BookingStatus.REQUESTED);
        when(bookingRepository.findByIdWithDetails(11L)).thenReturn(Optional.of(b2));
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.updateBookingStatusByProvider(
                        "ravi@example.com", 11L, new UpdateBookingStatusRequest(BookingStatus.REJECTED, "   ")
                )
        ).getStatusCode());
        assertEquals("REJECTED", bookingService.updateBookingStatusByProvider(
                "ravi@example.com", 11L, new UpdateBookingStatusRequest(BookingStatus.REJECTED, "Out of area")
        ).getStatus());
    }

    @Test
    void getBookingDetailsEnforcesOwnershipAndAllowsAdmin() {
        Booking b = buildBooking(12L, customer, BookingStatus.REQUESTED);
        when(bookingRepository.findByIdWithDetails(12L)).thenReturn(Optional.of(b));

        assertEquals(12L, bookingService.getBookingDetails("asha@example.com", 12L).getId());
        assertEquals(12L, bookingService.getBookingDetails("admin@example.com", 12L).getId());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> bookingService.getBookingDetails("rohan@example.com", 12L)
        ).getStatusCode());
    }

    private Booking buildBooking(Long id, User owner, BookingStatus status) {
        Booking b = new Booking(
                owner, service, "Pipe Fix", 60, new BigDecimal("599.00"),
                LocalDateTime.of(MONDAY, LocalTime.of(9, 0)),
                LocalDateTime.of(MONDAY, LocalTime.of(10, 0)),
                status
        );
        ReflectionTestUtils.setField(b, "id", id);
        return b;
    }
}
