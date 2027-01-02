package com.serveease.backend.service;

import com.serveease.backend.dto.booking.BookingResponse;
import com.serveease.backend.dto.booking.CancelBookingRequest;
import com.serveease.backend.dto.booking.CreateBookingRequest;
import com.serveease.backend.dto.booking.UpdateBookingStatusRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.BookingRepository;
import com.serveease.backend.repository.ProviderProfileRepository;
import com.serveease.backend.repository.ServiceRepository;
import com.serveease.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@org.springframework.stereotype.Service
public class BookingService {

    private static final Set<BookingStatus> CUSTOMER_CANCELLABLE_STATUSES = EnumSet.of(
            BookingStatus.REQUESTED,
            BookingStatus.ACCEPTED
    );

    private static final Map<BookingStatus, Set<BookingStatus>> PROVIDER_ALLOWED_TRANSITIONS =
            new EnumMap<>(BookingStatus.class);

    static {
        PROVIDER_ALLOWED_TRANSITIONS.put(
                BookingStatus.REQUESTED,
                EnumSet.of(BookingStatus.ACCEPTED, BookingStatus.REJECTED)
        );
        PROVIDER_ALLOWED_TRANSITIONS.put(
                BookingStatus.ACCEPTED,
                EnumSet.of(BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED)
        );
        PROVIDER_ALLOWED_TRANSITIONS.put(
                BookingStatus.IN_PROGRESS,
                EnumSet.of(BookingStatus.COMPLETED)
        );
        PROVIDER_ALLOWED_TRANSITIONS.put(BookingStatus.COMPLETED, EnumSet.noneOf(BookingStatus.class));
        PROVIDER_ALLOWED_TRANSITIONS.put(BookingStatus.REJECTED, EnumSet.noneOf(BookingStatus.class));
        PROVIDER_ALLOWED_TRANSITIONS.put(BookingStatus.CANCELLED, EnumSet.noneOf(BookingStatus.class));
    }

    private final BookingRepository bookingRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderProfileService providerProfileService;
    private final BookingAvailabilityService bookingAvailabilityService;
    private final UserRepository userRepository;
    private final Clock clock;

    @Autowired
    public BookingService(
            BookingRepository bookingRepository,
            ServiceRepository serviceRepository,
            ProviderProfileRepository providerProfileRepository,
            ProviderProfileService providerProfileService,
            BookingAvailabilityService bookingAvailabilityService,
            UserRepository userRepository) {
        this(
                bookingRepository,
                serviceRepository,
                providerProfileRepository,
                providerProfileService,
                bookingAvailabilityService,
                userRepository,
                Clock.systemDefaultZone()
        );
    }

    public BookingService(
            BookingRepository bookingRepository,
            ServiceRepository serviceRepository,
            ProviderProfileRepository providerProfileRepository,
            ProviderProfileService providerProfileService,
            BookingAvailabilityService bookingAvailabilityService,
            UserRepository userRepository,
            Clock clock) {
        this.bookingRepository = bookingRepository;
        this.serviceRepository = serviceRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.providerProfileService = providerProfileService;
        this.bookingAvailabilityService = bookingAvailabilityService;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional
    public BookingResponse createBooking(
            String authenticatedEmail,
            CreateBookingRequest request) {
        User customer = getAuthenticatedCustomer(authenticatedEmail);

        Service service = serviceRepository
                .findPublicById(request.getServiceId(), ApprovalStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Active service from an approved provider not found"
                ));

        Long providerId = service.getProviderProfile().getId();

        // Acquire pessimistic write lock on the owning provider BEFORE checking overlaps.
        ProviderProfile lockedProvider = providerProfileRepository
                .findByIdForUpdate(providerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Provider profile not found"
                ));

        if (lockedProvider.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Service is not available for booking"
            );
        }

        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime startDateTime = LocalDateTime.of(request.getDate(), request.getStartTime());
        LocalDateTime endDateTime = bookingAvailabilityService.validateRequestedSlot(
                lockedProvider,
                service,
                request.getDate(),
                request.getStartTime(),
                now
        );

        // Overlap check runs strictly AFTER acquiring the provider lock.
        List<Booking> overlaps = bookingRepository.findOverlappingBookings(
                lockedProvider.getId(),
                BookingAvailabilityService.BLOCKING_STATUSES,
                startDateTime,
                endDateTime
        );

        if (!overlaps.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The selected time slot overlaps with an existing booking"
            );
        }

        // Snapshot service details at booking time.
        Booking booking = new Booking(
                customer,
                service,
                service.getName(),
                service.getDurationMinutes(),
                service.getPrice(),
                startDateTime,
                endDateTime,
                BookingStatus.REQUESTED
        );

        Booking saved = bookingRepository.saveAndFlush(booking);
        return toResponse(saved, customer, lockedProvider);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listCustomerBookings(String authenticatedEmail) {
        User customer = getAuthenticatedCustomer(authenticatedEmail);

        return bookingRepository
                .findByCustomer_IdOrderByStartTimeDescIdDesc(customer.getId())
                .stream()
                .map(b -> toResponse(b, customer, b.getService().getProviderProfile()))
                .toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingDetails(String authenticatedEmail, Long bookingId) {
        User actor = getAuthenticatedUser(authenticatedEmail);
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));

        ProviderProfile bookingProvider = booking.getService().getProviderProfile();

        if (actor.getRole() == Role.ADMIN) {
            return toResponse(booking, booking.getCustomer(), bookingProvider);
        }

        if (actor.getRole() == Role.CUSTOMER) {
            if (!booking.getCustomer().getId().equals(actor.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You do not have permission to view this booking"
                );
            }
            return toResponse(booking, booking.getCustomer(), bookingProvider);
        }

        if (actor.getRole() == Role.PROVIDER) {
            ProviderProfile actorProvider =
                    providerProfileService.getAuthenticatedProvider(authenticatedEmail);
            if (!bookingProvider.getId().equals(actorProvider.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You do not have permission to view this booking"
                );
            }
            return toResponse(booking, booking.getCustomer(), bookingProvider);
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You do not have permission to view this booking"
        );
    }

    @Transactional
    public BookingResponse cancelBookingByCustomer(
            String authenticatedEmail,
            Long bookingId,
            CancelBookingRequest request) {
        User customer = getAuthenticatedCustomer(authenticatedEmail);
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));

        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to cancel this booking"
            );
        }

        if (!CUSTOMER_CANCELLABLE_STATUSES.contains(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Bookings with status " + booking.getStatus() + " cannot be cancelled"
            );
        }

        String reason = request != null ? trimToNull(request.getReason()) : null;
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setStatusReason(reason);

        Booking saved = bookingRepository.saveAndFlush(booking);
        return toResponse(saved, customer, saved.getService().getProviderProfile());
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listProviderBookings(String authenticatedEmail) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        return bookingRepository
                .findByService_ProviderProfile_IdOrderByStartTimeDescIdDesc(provider.getId())
                .stream()
                .map(b -> toResponse(b, b.getCustomer(), provider))
                .toList();
    }

    @Transactional
    public BookingResponse updateBookingStatusByProvider(
            String authenticatedEmail,
            Long bookingId,
            UpdateBookingStatusRequest request) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));

        ProviderProfile bookingProvider = booking.getService().getProviderProfile();
        if (!bookingProvider.getId().equals(provider.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to update this booking"
            );
        }

        BookingStatus nextStatus = request.getStatus();
        Set<BookingStatus> allowed = PROVIDER_ALLOWED_TRANSITIONS.getOrDefault(
                booking.getStatus(),
                Set.of()
        );

        if (!allowed.contains(nextStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot transition booking from " + booking.getStatus() + " to " + nextStatus
            );
        }

        if (nextStatus == BookingStatus.ACCEPTED
                && provider.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only approved providers can accept bookings"
            );
        }

        String reason = trimToNull(request.getReason());
        if ((nextStatus == BookingStatus.REJECTED || nextStatus == BookingStatus.CANCELLED)
                && reason == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A reason is required when marking a booking as " + nextStatus
            );
        }

        booking.setStatus(nextStatus);
        if (reason != null) {
            booking.setStatusReason(reason);
        }

        Booking saved = bookingRepository.saveAndFlush(booking);
        return toResponse(saved, saved.getCustomer(), provider);
    }

    private User getAuthenticatedUser(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required"
            );
        }

        return userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
    }

    private User getAuthenticatedCustomer(String email) {
        User user = getAuthenticatedUser(email);
        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Customer account is required"
            );
        }
        return user;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private BookingResponse toResponse(
            Booking booking,
            User customer,
            ProviderProfile provider) {
        return new BookingResponse(
                booking.getId(),
                customer.getId(),
                customer.getName(),
                booking.getService().getId(),
                booking.getServiceName(),
                provider.getId(),
                provider.getBusinessName(),
                booking.getDurationMinutes(),
                booking.getPrice(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus().name(),
                booking.getStatusReason(),
                booking.getCreatedAt(),
                booking.getUpdatedAt()
        );
    }
}
