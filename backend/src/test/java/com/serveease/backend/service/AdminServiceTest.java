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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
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

class AdminServiceTest {

    private UserRepository userRepository;
    private ProviderProfileRepository providerProfileRepository;
    private ServiceRepository serviceRepository;
    private BookingRepository bookingRepository;
    private AdminService adminService;

    private User admin;
    private User customer;
    private User providerUser;
    private ProviderProfile pendingProvider;
    private ProviderProfile approvedProvider;
    private Service sampleService;
    private Booking sampleBooking;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        providerProfileRepository = mock(ProviderProfileRepository.class);
        serviceRepository = mock(ServiceRepository.class);
        bookingRepository = mock(BookingRepository.class);
        adminService = new AdminService(
                userRepository,
                providerProfileRepository,
                serviceRepository,
                bookingRepository
        );

        admin = new User("Admin", "admin@example.com", "9000000001", "secret-hash", Role.ADMIN);
        ReflectionTestUtils.setField(admin, "id", 1L);

        customer = new User("Asha", "asha@example.com", "9000000002", "secret-hash", Role.CUSTOMER);
        ReflectionTestUtils.setField(customer, "id", 2L);

        providerUser = new User("Ravi", "ravi@example.com", "9000000003", "secret-hash", Role.PROVIDER);
        ReflectionTestUtils.setField(providerUser, "id", 3L);

        pendingProvider = new ProviderProfile(providerUser);
        ReflectionTestUtils.setField(pendingProvider, "id", 10L);
        pendingProvider.setBusinessName("Ravi Plumbing");
        pendingProvider.setApprovalStatus(ApprovalStatus.PENDING);

        approvedProvider = new ProviderProfile(providerUser);
        ReflectionTestUtils.setField(approvedProvider, "id", 11L);
        approvedProvider.setBusinessName("ClearFlow");
        approvedProvider.setApprovalStatus(ApprovalStatus.APPROVED);

        sampleService = new Service(
                approvedProvider, "Pipe Fix", ServiceCategory.PLUMBING, "Desc", 60, new BigDecimal("500.00"), false
        );
        ReflectionTestUtils.setField(sampleService, "id", 100L);

        sampleBooking = new Booking(
                customer, sampleService, "Pipe Fix", 60, new BigDecimal("500.00"),
                LocalDateTime.of(2027, 1, 10, 10, 0),
                LocalDateTime.of(2027, 1, 10, 11, 0),
                BookingStatus.REQUESTED
        );
        ReflectionTestUtils.setField(sampleBooking, "id", 200L);

        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(customer));
        when(userRepository.findByEmail("ravi@example.com")).thenReturn(Optional.of(providerUser));
        when(providerProfileRepository.saveAndFlush(any(ProviderProfile.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void adminCanApprovePendingProvider() {
        when(providerProfileRepository.findByIdWithUser(10L))
                .thenReturn(Optional.of(pendingProvider));

        AdminProviderResponse response = adminService.updateProviderApproval(
                "admin@example.com",
                10L,
                new UpdateProviderApprovalRequest(ApprovalStatus.APPROVED)
        );

        assertEquals("APPROVED", response.getApprovalStatus());
        assertEquals(10L, response.getId());
        verify(providerProfileRepository).saveAndFlush(pendingProvider);
    }

    @Test
    void adminCanRejectPendingProvider() {
        when(providerProfileRepository.findByIdWithUser(10L))
                .thenReturn(Optional.of(pendingProvider));

        AdminProviderResponse response = adminService.updateProviderApproval(
                "admin@example.com",
                10L,
                new UpdateProviderApprovalRequest(ApprovalStatus.REJECTED)
        );

        assertEquals("REJECTED", response.getApprovalStatus());
    }

    @Test
    void invalidApprovalTransitionsAreRejected() {
        when(providerProfileRepository.findByIdWithUser(11L))
                .thenReturn(Optional.of(approvedProvider));
        when(providerProfileRepository.findByIdWithUser(10L))
                .thenReturn(Optional.of(pendingProvider));

        // Already approved -> cannot reject again
        assertEquals(HttpStatus.CONFLICT, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateProviderApproval(
                        "admin@example.com",
                        11L,
                        new UpdateProviderApprovalRequest(ApprovalStatus.REJECTED)
                )
        ).getStatusCode());

        // Cannot set back to PENDING
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateProviderApproval(
                        "admin@example.com",
                        10L,
                        new UpdateProviderApprovalRequest(ApprovalStatus.PENDING)
                )
        ).getStatusCode());
    }

    @Test
    void customerAndProviderCannotApproveProvidersOrAccessAdminOversight() {
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateProviderApproval(
                        "asha@example.com", 10L, new UpdateProviderApprovalRequest(ApprovalStatus.APPROVED)
                )
        ).getStatusCode());

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> adminService.updateProviderApproval(
                        "ravi@example.com", 10L, new UpdateProviderApprovalRequest(ApprovalStatus.APPROVED)
                )
        ).getStatusCode());

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listUsers("asha@example.com", null, 0, 20)
        ).getStatusCode());

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listServices("ravi@example.com", null, null, 0, 20)
        ).getStatusCode());

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(
                ResponseStatusException.class,
                () -> adminService.listBookings("asha@example.com", null, 0, 20)
        ).getStatusCode());
    }

    @Test
    void adminCanListUsersServicesAndBookings() {
        when(userRepository.findAll(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(customer, providerUser)));
        when(serviceRepository.findAdminAll(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleService)));
        when(bookingRepository.findAdminAll(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleBooking)));

        PagedResponse<UserProfileResponse> users =
                adminService.listUsers("admin@example.com", null, 0, 20);
        assertEquals(2, users.getContent().size());
        assertEquals("CUSTOMER", users.getContent().get(0).getRole());

        PagedResponse<AdminServiceResponse> services =
                adminService.listServices("admin@example.com", null, null, 0, 20);
        assertEquals(1, services.getContent().size());
        assertFalse(services.getContent().get(0).getActive()); // includes inactive

        PagedResponse<BookingResponse> bookings =
                adminService.listBookings("admin@example.com", null, 0, 20);
        assertEquals(1, bookings.getContent().size());
        assertEquals("REQUESTED", bookings.getContent().get(0).getStatus());
    }
}
