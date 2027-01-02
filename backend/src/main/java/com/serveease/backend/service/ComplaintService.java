package com.serveease.backend.service;

import com.serveease.backend.dto.common.PagedResponse;
import com.serveease.backend.dto.complaint.ComplaintResponse;
import com.serveease.backend.dto.complaint.CreateComplaintRequest;
import com.serveease.backend.dto.complaint.UpdateComplaintStatusRequest;
import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import com.serveease.backend.entity.Complaint;
import com.serveease.backend.entity.ComplaintCategory;
import com.serveease.backend.entity.ComplaintStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.BookingRepository;
import com.serveease.backend.repository.ComplaintRepository;
import com.serveease.backend.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@org.springframework.stereotype.Service
public class ComplaintService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.desc("createdAt"),
            Sort.Order.desc("id")
    );

    private static final Set<BookingStatus> ELIGIBLE_BOOKING_STATUSES = EnumSet.of(
            BookingStatus.COMPLETED,
            BookingStatus.CANCELLED,
            BookingStatus.REJECTED
    );

    private static final Map<ComplaintStatus, Set<ComplaintStatus>> ALLOWED_ADMIN_TRANSITIONS =
            new EnumMap<>(ComplaintStatus.class);

    static {
        ALLOWED_ADMIN_TRANSITIONS.put(
                ComplaintStatus.OPEN,
                EnumSet.of(ComplaintStatus.UNDER_REVIEW, ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED)
        );
        ALLOWED_ADMIN_TRANSITIONS.put(
                ComplaintStatus.UNDER_REVIEW,
                EnumSet.of(ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED)
        );
        ALLOWED_ADMIN_TRANSITIONS.put(ComplaintStatus.RESOLVED, EnumSet.noneOf(ComplaintStatus.class));
        ALLOWED_ADMIN_TRANSITIONS.put(ComplaintStatus.REJECTED, EnumSet.noneOf(ComplaintStatus.class));
    }

    private final ComplaintRepository complaintRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final AdminService adminService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            BookingRepository bookingRepository,
            UserRepository userRepository,
            AdminService adminService) {
        this.complaintRepository = complaintRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.adminService = adminService;
    }

    @Transactional
    public ComplaintResponse createComplaint(
            String authenticatedEmail,
            CreateComplaintRequest request) {
        User customer = getAuthenticatedCustomer(authenticatedEmail);

        Booking booking = bookingRepository.findByIdWithDetails(request.getBookingId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));

        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only submit a complaint for your own bookings"
            );
        }

        if (!ELIGIBLE_BOOKING_STATUSES.contains(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Complaints can only be submitted for COMPLETED, CANCELLED, or REJECTED bookings (current status: "
                            + booking.getStatus() + ")"
            );
        }

        if (complaintRepository.existsByBooking_Id(booking.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A complaint has already been submitted for this booking"
            );
        }

        String description = trimToNull(request.getDescription());
        if (description == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Complaint description is required"
            );
        }

        Complaint complaint = new Complaint(
                booking,
                request.getCategory(),
                description,
                ComplaintStatus.OPEN
        );

        Complaint saved = complaintRepository.saveAndFlush(complaint);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> listMyComplaints(String authenticatedEmail) {
        User customer = getAuthenticatedCustomer(authenticatedEmail);

        return complaintRepository.findByCustomerIdWithDetails(customer.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getComplaintById(String authenticatedEmail, Long complaintId) {
        User actor = getAuthenticatedUser(authenticatedEmail);

        if (actor.getRole() != Role.CUSTOMER && actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to view this complaint"
            );
        }

        Complaint complaint = complaintRepository.findByIdWithDetails(complaintId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Complaint not found"
                ));

        if (actor.getRole() == Role.CUSTOMER
                && !complaint.getBooking().getCustomer().getId().equals(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to view this complaint"
            );
        }

        return toResponse(complaint);
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getComplaintByBookingId(
            String authenticatedEmail,
            Long bookingId) {
        User actor = getAuthenticatedUser(authenticatedEmail);

        if (actor.getRole() != Role.CUSTOMER && actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to view this complaint"
            );
        }

        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));

        if (actor.getRole() == Role.CUSTOMER
                && !booking.getCustomer().getId().equals(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to view complaints for this booking"
            );
        }

        Complaint complaint = complaintRepository.findByBookingIdWithDetails(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No complaint found for this booking"
                ));

        return toResponse(complaint);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ComplaintResponse> listAdminComplaints(
            String authenticatedEmail,
            String statusParam,
            String categoryParam,
            int page,
            int size) {
        adminService.getAuthenticatedAdmin(authenticatedEmail);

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

        Pageable pageable = PageRequest.of(page, Math.min(size, MAX_PAGE_SIZE), DEFAULT_SORT);
        ComplaintStatus status = parseEnum(statusParam, ComplaintStatus.class, "complaint status");
        ComplaintCategory category = parseEnum(categoryParam, ComplaintCategory.class, "complaint category");

        Page<Complaint> result;
        if (status != null && category != null) {
            result = complaintRepository.findAdminByStatusAndCategory(status, category, pageable);
        } else if (status != null) {
            result = complaintRepository.findAdminByStatus(status, pageable);
        } else if (category != null) {
            result = complaintRepository.findAdminByCategory(category, pageable);
        } else {
            result = complaintRepository.findAdminAll(pageable);
        }

        return PagedResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getAdminComplaintById(
            String authenticatedEmail,
            Long complaintId) {
        adminService.getAuthenticatedAdmin(authenticatedEmail);

        Complaint complaint = complaintRepository.findByIdWithDetails(complaintId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Complaint not found"
                ));

        return toResponse(complaint);
    }

    @Transactional
    public ComplaintResponse updateComplaintStatusByAdmin(
            String authenticatedEmail,
            Long complaintId,
            UpdateComplaintStatusRequest request) {
        User admin = adminService.getAuthenticatedAdmin(authenticatedEmail);

        Complaint complaint = complaintRepository.findByIdWithDetails(complaintId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Complaint not found"
                ));

        ComplaintStatus currentStatus = complaint.getStatus();
        ComplaintStatus nextStatus = request.getStatus();
        Set<ComplaintStatus> allowed = ALLOWED_ADMIN_TRANSITIONS.getOrDefault(
                currentStatus,
                Set.of()
        );

        if (!allowed.contains(nextStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot transition complaint from " + currentStatus + " to " + nextStatus
            );
        }

        String adminResponse = trimToNull(request.getAdminResponse());
        boolean isTerminal = (nextStatus == ComplaintStatus.RESOLVED
                || nextStatus == ComplaintStatus.REJECTED);

        if (isTerminal && adminResponse == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An administrative response is required to mark a complaint as " + nextStatus
            );
        }

        complaint.setStatus(nextStatus);
        complaint.setReviewedByAdmin(admin);
        if (adminResponse != null) {
            complaint.setAdminResponse(adminResponse);
        }
        if (isTerminal) {
            complaint.setResolvedAt(LocalDateTime.now());
        }

        Complaint saved = complaintRepository.saveAndFlush(complaint);
        return toResponse(saved);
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

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private ComplaintResponse toResponse(Complaint complaint) {
        Booking booking = complaint.getBooking();
        User customer = booking.getCustomer();
        Service service = booking.getService();
        ProviderProfile provider = service.getProviderProfile();
        User admin = complaint.getReviewedByAdmin();

        return new ComplaintResponse(
                complaint.getId(),
                booking.getId(),
                booking.getStatus().name(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getPrice(),
                service.getId(),
                booking.getServiceName(),
                customer.getId(),
                customer.getName(),
                provider.getId(),
                provider.getBusinessName(),
                complaint.getCategory().name(),
                complaint.getDescription(),
                complaint.getStatus().name(),
                complaint.getAdminResponse(),
                admin != null ? admin.getId() : null,
                admin != null ? admin.getName() : null,
                complaint.getResolvedAt(),
                complaint.getCreatedAt(),
                complaint.getUpdatedAt()
        );
    }
}
