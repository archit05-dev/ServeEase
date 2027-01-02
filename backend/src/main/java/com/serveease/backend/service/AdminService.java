package com.serveease.backend.service;

import com.serveease.backend.dto.admin.AdminProviderResponse;
import com.serveease.backend.dto.admin.AdminServiceResponse;
import com.serveease.backend.dto.admin.UpdateProviderApprovalRequest;
import com.serveease.backend.dto.auth.UserProfileResponse;
import com.serveease.backend.dto.booking.BookingResponse;
import com.serveease.backend.dto.common.PagedResponse;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.BookingRepository;
import com.serveease.backend.repository.ProviderProfileRepository;
import com.serveease.backend.repository.ServiceRepository;
import com.serveease.backend.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.stereotype.Service
public class AdminService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.desc("createdAt"),
            Sort.Order.desc("id")
    );

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final ServiceRepository serviceRepository;
    private final BookingRepository bookingRepository;

    public AdminService(
            UserRepository userRepository,
            ProviderProfileRepository providerProfileRepository,
            ServiceRepository serviceRepository,
            BookingRepository bookingRepository) {
        this.userRepository = userRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.serviceRepository = serviceRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public User getAuthenticatedAdmin(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required"
            );
        }

        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access is required"
            );
        }

        return user;
    }

    // --- Provider Management ---

    @Transactional(readOnly = true)
    public PagedResponse<AdminProviderResponse> listProviders(
            String authenticatedEmail,
            String statusParam,
            int page,
            int size) {
        getAuthenticatedAdmin(authenticatedEmail);
        Pageable pageable = buildPageable(page, size);
        ApprovalStatus status = parseEnum(statusParam, ApprovalStatus.class, "approval status");

        Page<ProviderProfile> result = status != null
                ? providerProfileRepository.findAdminByApprovalStatus(status, pageable)
                : providerProfileRepository.findAdminAll(pageable);

        return PagedResponse.from(result.map(this::toProviderResponse));
    }

    @Transactional(readOnly = true)
    public AdminProviderResponse getProviderById(String authenticatedEmail, Long id) {
        getAuthenticatedAdmin(authenticatedEmail);
        ProviderProfile provider = providerProfileRepository.findByIdWithUser(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Provider profile not found"
                ));
        return toProviderResponse(provider);
    }

    @Transactional
    public AdminProviderResponse updateProviderApproval(
            String authenticatedEmail,
            Long id,
            UpdateProviderApprovalRequest request) {
        getAuthenticatedAdmin(authenticatedEmail);

        ProviderProfile provider = providerProfileRepository.findByIdWithUser(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Provider profile not found"
                ));

        ApprovalStatus targetStatus = request.getApprovalStatus();
        if (targetStatus == null || targetStatus == ApprovalStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Approval status must be APPROVED or REJECTED"
            );
        }

        if (provider.getApprovalStatus() != ApprovalStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Provider has already been processed (current status: "
                            + provider.getApprovalStatus() + ")"
            );
        }

        provider.setApprovalStatus(targetStatus);
        ProviderProfile saved = providerProfileRepository.saveAndFlush(provider);
        return toProviderResponse(saved);
    }

    // --- User Oversight ---

    @Transactional(readOnly = true)
    public PagedResponse<UserProfileResponse> listUsers(
            String authenticatedEmail,
            String roleParam,
            int page,
            int size) {
        getAuthenticatedAdmin(authenticatedEmail);
        Pageable pageable = buildPageable(page, size);
        Role role = parseEnum(roleParam, Role.class, "role");

        Page<User> result = role != null
                ? userRepository.findByRole(role, pageable)
                : userRepository.findAll(pageable);

        return PagedResponse.from(result.map(this::toUserResponse));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getUserById(String authenticatedEmail, Long id) {
        getAuthenticatedAdmin(authenticatedEmail);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
        return toUserResponse(user);
    }

    // --- Service Oversight ---

    @Transactional(readOnly = true)
    public PagedResponse<AdminServiceResponse> listServices(
            String authenticatedEmail,
            String categoryParam,
            String approvalStatusParam,
            int page,
            int size) {
        getAuthenticatedAdmin(authenticatedEmail);
        Pageable pageable = buildPageable(page, size);
        ServiceCategory category = parseEnum(categoryParam, ServiceCategory.class, "service category");
        ApprovalStatus approvalStatus = parseEnum(
                approvalStatusParam, ApprovalStatus.class, "provider approval status"
        );

        Page<Service> result;
        if (category != null && approvalStatus != null) {
            result = serviceRepository.findAdminByCategoryAndApprovalStatus(
                    category, approvalStatus, pageable
            );
        } else if (category != null) {
            result = serviceRepository.findAdminByCategory(category, pageable);
        } else if (approvalStatus != null) {
            result = serviceRepository.findAdminByApprovalStatus(approvalStatus, pageable);
        } else {
            result = serviceRepository.findAdminAll(pageable);
        }

        return PagedResponse.from(result.map(this::toServiceResponse));
    }

    @Transactional(readOnly = true)
    public AdminServiceResponse getServiceById(String authenticatedEmail, Long id) {
        getAuthenticatedAdmin(authenticatedEmail);
        Service service = serviceRepository.findByIdWithProvider(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service not found"
                ));
        return toServiceResponse(service);
    }

    // --- Booking Oversight ---

    @Transactional(readOnly = true)
    public PagedResponse<BookingResponse> listBookings(
            String authenticatedEmail,
            String statusParam,
            int page,
            int size) {
        getAuthenticatedAdmin(authenticatedEmail);
        Pageable pageable = buildPageable(page, size);
        BookingStatus status = parseEnum(statusParam, BookingStatus.class, "booking status");

        Page<Booking> result = status != null
                ? bookingRepository.findAdminByStatus(status, pageable)
                : bookingRepository.findAdminAll(pageable);

        return PagedResponse.from(result.map(this::toBookingResponse));
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(String authenticatedEmail, Long id) {
        getAuthenticatedAdmin(authenticatedEmail);
        Booking booking = bookingRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));
        return toBookingResponse(booking);
    }

    // --- Helpers ---

    private Pageable buildPageable(int page, int size) {
        if (page < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page index must not be negative"
            );
        }
        if (size < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page size must be at least 1"
            );
        }
        return PageRequest.of(page, Math.min(size, MAX_PAGE_SIZE), DEFAULT_SORT);
    }

    private <E extends Enum<E>> E parseEnum(String raw, Class<E> enumType, String label) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(enumType, raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid " + label + " value: " + raw.trim()
            );
        }
    }

    private AdminProviderResponse toProviderResponse(ProviderProfile provider) {
        User owner = provider.getUser();
        return new AdminProviderResponse(
                provider.getId(),
                owner.getId(),
                owner.getName(),
                owner.getEmail(),
                owner.getPhone(),
                provider.getBusinessName(),
                provider.getDescription(),
                provider.getAddress(),
                ProviderAvailabilityService.resolveSlotInterval(provider),
                provider.getApprovalStatus().name(),
                provider.getCreatedAt(),
                provider.getUpdatedAt()
        );
    }

    private UserProfileResponse toUserResponse(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().name(),
                user.getCreatedAt()
        );
    }

    private AdminServiceResponse toServiceResponse(Service service) {
        ProviderProfile provider = service.getProviderProfile();
        return new AdminServiceResponse(
                service.getId(),
                service.getName(),
                service.getCategory().name(),
                service.getDescription(),
                service.getDurationMinutes(),
                service.getPrice(),
                service.getActive(),
                provider.getId(),
                provider.getBusinessName(),
                provider.getApprovalStatus().name(),
                service.getCreatedAt(),
                service.getUpdatedAt()
        );
    }

    private BookingResponse toBookingResponse(Booking booking) {
        User customer = booking.getCustomer();
        Service service = booking.getService();
        ProviderProfile provider = service.getProviderProfile();
        return new BookingResponse(
                booking.getId(),
                customer.getId(),
                customer.getName(),
                service.getId(),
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
