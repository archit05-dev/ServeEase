package com.serveease.backend.service;

import com.serveease.backend.dto.complaint.ComplaintResponse;
import com.serveease.backend.dto.complaint.CreateComplaintRequest;
import com.serveease.backend.dto.complaint.UpdateComplaintStatusRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import com.serveease.backend.entity.Complaint;
import com.serveease.backend.entity.ComplaintCategory;
import com.serveease.backend.entity.ComplaintStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.BookingRepository;
import com.serveease.backend.repository.ComplaintRepository;
import com.serveease.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ComplaintServiceTest {

    private ComplaintRepository complaintRepository;
    private BookingRepository bookingRepository;
    private UserRepository userRepository;
    private AdminService adminService;
    private ComplaintService complaintService;

    private User customer;
    private User otherCustomer;
    private User providerUser;
    private User admin;
    private Service service;

    @BeforeEach
    void setUp() {
        complaintRepository = mock(ComplaintRepository.class);
        bookingRepository = mock(BookingRepository.class);
        userRepository = mock(UserRepository.class);
        adminService = mock(AdminService.class);

        complaintService = new ComplaintService(
                complaintRepository,
                bookingRepository,
                userRepository,
                adminService
        );

        customer = new User("Asha", "asha@example.com", "9000000001", "pw", Role.CUSTOMER);
        ReflectionTestUtils.setField(customer, "id", 1L);

        otherCustomer = new User("Rohan", "rohan@example.com", "9000000002", "pw", Role.CUSTOMER);
        ReflectionTestUtils.setField(otherCustomer, "id", 2L);

        providerUser = new User("Ravi", "ravi@example.com", "9000000003", "pw", Role.PROVIDER);
        ReflectionTestUtils.setField(providerUser, "id", 3L);

        admin = new User("Admin", "admin@example.com", "9000000004", "pw", Role.ADMIN);
        ReflectionTestUtils.setField(admin, "id", 4L);

        ProviderProfile provider = new ProviderProfile(providerUser);
        ReflectionTestUtils.setField(provider, "id", 10L);
        provider.setBusinessName("ClearFlow");
        provider.setApprovalStatus(ApprovalStatus.APPROVED);

        service = new Service(
                provider, "Pipe Fix", ServiceCategory.PLUMBING, "Desc", 60, new BigDecimal("500.00"), true
        );
        ReflectionTestUtils.setField(service, "id", 100L);

        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(customer));
        when(userRepository.findByEmail("rohan@example.com")).thenReturn(Optional.of(otherCustomer));
        when(userRepository.findByEmail("ravi@example.com")).thenReturn(Optional.of(providerUser));
        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(adminService.getAuthenticatedAdmin("admin@example.com")).thenReturn(admin);
        when(adminService.getAuthenticatedAdmin("asha@example.com"))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin required"));
        when(adminService.getAuthenticatedAdmin("ravi@example.com"))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin required"));
        when(complaintRepository.saveAndFlush(any(Complaint.class))).thenAnswer(inv -> {
            Complaint c = inv.getArgument(0);
            if (c.getId() == null) {
                ReflectionTestUtils.setField(c, "id", 900L);
            }
            return c;
        });
    }

    private Booking buildBooking(Long id, User owner, BookingStatus status) {
        Booking b = new Booking(
                owner, service, "Pipe Fix", 60, new BigDecimal("500.00"),
                LocalDateTime.of(2027, 1, 10, 9, 0),
                LocalDateTime.of(2027, 1, 10, 10, 0),
                status
        );
        ReflectionTestUtils.setField(b, "id", id);
        return b;
    }

    private CreateComplaintRequest buildCreateRequest(Long bookingId, ComplaintCategory category, String desc) {
        CreateComplaintRequest req = new CreateComplaintRequest();
        req.setBookingId(bookingId);
        req.setCategory(category);
        req.setDescription(desc);
        return req;
    }

    @Test
    void customerCanCreateComplaintForEligibleTerminalBookings() {
        for (BookingStatus eligible : List.of(
                BookingStatus.COMPLETED, BookingStatus.CANCELLED, BookingStatus.REJECTED)) {
            Long bId = (long) eligible.ordinal() + 1;
            Booking booking = buildBooking(bId, customer, eligible);
            when(bookingRepository.findByIdWithDetails(bId)).thenReturn(Optional.of(booking));
            when(complaintRepository.existsByBooking_Id(bId)).thenReturn(false);

            ComplaintResponse response = complaintService.createComplaint(
                    "asha@example.com",
                    buildCreateRequest(bId, ComplaintCategory.SERVICE_QUALITY, "Leak returned.")
            );

            assertEquals("OPEN", response.getStatus());
            assertEquals("SERVICE_QUALITY", response.getCategory());
            assertEquals(bId, response.getBookingId());
            assertNull(response.getAdminResponse());
        }
    }

    @Test
    void complaintFailsForIneligibleActiveBookings() {
        for (BookingStatus active : List.of(
                BookingStatus.REQUESTED, BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS)) {
            Long bId = (long) active.ordinal() + 50;
            Booking booking = buildBooking(bId, customer, active);
            when(bookingRepository.findByIdWithDetails(bId)).thenReturn(Optional.of(booking));

            ResponseStatusException ex = assertThrows(
                    ResponseStatusException.class,
                    () -> complaintService.createComplaint(
                            "asha@example.com",
                            buildCreateRequest(bId, ComplaintCategory.BOOKING_ISSUE, "Issue")
                    )
            );
            assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        }
    }

    @Test
    void customerCannotComplainAboutAnotherCustomersBookingOrDuplicate() {
        Booking otherBooking = buildBooking(70L, otherCustomer, BookingStatus.COMPLETED);
        when(bookingRepository.findByIdWithDetails(70L)).thenReturn(Optional.of(otherBooking));

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.createComplaint(
                        "asha@example.com",
                        buildCreateRequest(70L, ComplaintCategory.OTHER, "Not mine")
                )
        ).getStatusCode());

        Booking ownBooking = buildBooking(71L, customer, BookingStatus.COMPLETED);
        when(bookingRepository.findByIdWithDetails(71L)).thenReturn(Optional.of(ownBooking));
        when(complaintRepository.existsByBooking_Id(71L)).thenReturn(true);

        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.createComplaint(
                        "asha@example.com",
                        buildCreateRequest(71L, ComplaintCategory.OTHER, "Second complaint")
                )
        ).getStatusCode());
    }

    @Test
    void customerListsOwnComplaintsAndProviderAndOtherCustomerAreForbidden() {
        Booking booking = buildBooking(80L, customer, BookingStatus.COMPLETED);
        Complaint complaint = new Complaint(
                booking, ComplaintCategory.SERVICE_QUALITY, "Poor finish", ComplaintStatus.OPEN
        );
        ReflectionTestUtils.setField(complaint, "id", 800L);

        when(complaintRepository.findByCustomerIdWithDetails(1L)).thenReturn(List.of(complaint));
        when(complaintRepository.findByIdWithDetails(800L)).thenReturn(Optional.of(complaint));

        assertEquals(1, complaintService.listMyComplaints("asha@example.com").size());
        assertEquals(800L, complaintService.getComplaintById("asha@example.com", 800L).getId());
        assertEquals(800L, complaintService.getComplaintById("admin@example.com", 800L).getId());

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.getComplaintById("rohan@example.com", 800L)
        ).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.getComplaintById("ravi@example.com", 800L)
        ).getStatusCode());
    }

    @Test
    void adminComplaintLifecycleRequiresResponseAndEnforcesTerminalImmutability() {
        Booking booking = buildBooking(90L, customer, BookingStatus.COMPLETED);
        Complaint complaint = new Complaint(
                booking, ComplaintCategory.PAYMENT_ISSUE, "Overcharged", ComplaintStatus.OPEN
        );
        ReflectionTestUtils.setField(complaint, "id", 900L);
        when(complaintRepository.findByIdWithDetails(900L)).thenReturn(Optional.of(complaint));

        // Non-admin cannot review
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.updateComplaintStatusByAdmin(
                        "asha@example.com", 900L, new UpdateComplaintStatusRequest(ComplaintStatus.UNDER_REVIEW, null)
                )
        ).getStatusCode());

        // OPEN -> UNDER_REVIEW
        ComplaintResponse reviewing = complaintService.updateComplaintStatusByAdmin(
                "admin@example.com", 900L, new UpdateComplaintStatusRequest(ComplaintStatus.UNDER_REVIEW, null)
        );
        assertEquals("UNDER_REVIEW", reviewing.getStatus());
        assertEquals(admin.getId(), reviewing.getReviewedByAdminId());
        assertNull(reviewing.getResolvedAt());

        // Resolving without response rejected
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.updateComplaintStatusByAdmin(
                        "admin@example.com", 900L, new UpdateComplaintStatusRequest(ComplaintStatus.RESOLVED, "   ")
                )
        ).getStatusCode());

        // UNDER_REVIEW -> RESOLVED with response
        ComplaintResponse resolved = complaintService.updateComplaintStatusByAdmin(
                "admin@example.com", 900L,
                new UpdateComplaintStatusRequest(ComplaintStatus.RESOLVED, "Refund issued.")
        );
        assertEquals("RESOLVED", resolved.getStatus());
        assertEquals("Refund issued.", resolved.getAdminResponse());
        assertNotNull(resolved.getResolvedAt());

        // Terminal complaint cannot be modified
        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.updateComplaintStatusByAdmin(
                        "admin@example.com", 900L,
                        new UpdateComplaintStatusRequest(ComplaintStatus.REJECTED, "Reversing")
                )
        ).getStatusCode());
    }

    @Test
    void adminCanRejectDirectlyFromOpenWithResponse() {
        Booking booking = buildBooking(91L, customer, BookingStatus.REJECTED);
        Complaint complaint = new Complaint(
                booking, ComplaintCategory.BOOKING_ISSUE, "Rejected", ComplaintStatus.OPEN
        );
        ReflectionTestUtils.setField(complaint, "id", 901L);
        when(complaintRepository.findByIdWithDetails(901L)).thenReturn(Optional.of(complaint));

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.updateComplaintStatusByAdmin(
                        "admin@example.com", 901L, new UpdateComplaintStatusRequest(ComplaintStatus.REJECTED, "")
                )
        ).getStatusCode());

        ComplaintResponse rejected = complaintService.updateComplaintStatusByAdmin(
                "admin@example.com", 901L,
                new UpdateComplaintStatusRequest(ComplaintStatus.REJECTED, "Rejected within policy window.")
        );
        assertEquals("REJECTED", rejected.getStatus());
        assertNotNull(rejected.getResolvedAt());
    }

    @Test
    void getComplaintByBookingIdEnforcesOwnershipRolesAndNotFoundCases() {
        Booking ownBooking = buildBooking(200L, customer, BookingStatus.COMPLETED);
        Booking noComplaintBooking = buildBooking(201L, customer, BookingStatus.COMPLETED);
        Complaint complaint = new Complaint(
                ownBooking, ComplaintCategory.SERVICE_QUALITY, "Issue", ComplaintStatus.OPEN
        );
        ReflectionTestUtils.setField(complaint, "id", 2000L);

        when(bookingRepository.findByIdWithDetails(200L)).thenReturn(Optional.of(ownBooking));
        when(bookingRepository.findByIdWithDetails(201L)).thenReturn(Optional.of(noComplaintBooking));
        when(bookingRepository.findByIdWithDetails(999L)).thenReturn(Optional.empty());
        when(complaintRepository.findByBookingIdWithDetails(200L)).thenReturn(Optional.of(complaint));
        when(complaintRepository.findByBookingIdWithDetails(201L)).thenReturn(Optional.empty());

        // Owning customer succeeds
        assertEquals(2000L, complaintService.getComplaintByBookingId("asha@example.com", 200L).getId());
        // Admin succeeds
        assertEquals(2000L, complaintService.getComplaintByBookingId("admin@example.com", 200L).getId());
        // Another customer forbidden (IDOR prevention)
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.getComplaintByBookingId("rohan@example.com", 200L)
        ).getStatusCode());
        // Provider forbidden
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.getComplaintByBookingId("ravi@example.com", 200L)
        ).getStatusCode());
        // Nonexistent booking -> 404
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.getComplaintByBookingId("asha@example.com", 999L)
        ).getStatusCode());
        // Existing booking without complaint -> 404
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> complaintService.getComplaintByBookingId("asha@example.com", 201L)
        ).getStatusCode());
    }
}
