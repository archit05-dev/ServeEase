package com.serveease.backend.service;

import com.serveease.backend.dto.provider.ProviderServiceRequest;
import com.serveease.backend.dto.provider.ProviderServiceResponse;
import com.serveease.backend.dto.provider.UpdateServiceStatusRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.ServiceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ProviderServiceManagementServiceTest {

    private ProviderProfileService providerProfileService;
    private ServiceRepository serviceRepository;
    private ProviderServiceManagementService serviceManagement;
    private ProviderProfile approvedProvider;
    private ProviderProfile pendingProvider;

    @BeforeEach
    void setUp() {
        providerProfileService = mock(ProviderProfileService.class);
        serviceRepository = mock(ServiceRepository.class);
        serviceManagement = new ProviderServiceManagementService(
                providerProfileService,
                serviceRepository
        );

        User approvedUser = new User("Ravi", "ravi@example.com", "9876543210", "pw", Role.PROVIDER);
        approvedProvider = new ProviderProfile(approvedUser);
        ReflectionTestUtils.setField(approvedProvider, "id", 10L);
        approvedProvider.setApprovalStatus(ApprovalStatus.APPROVED);

        User pendingUser = new User("Meera", "meera@example.com", "9876543211", "pw", Role.PROVIDER);
        pendingProvider = new ProviderProfile(pendingUser);
        ReflectionTestUtils.setField(pendingProvider, "id", 20L);
        pendingProvider.setApprovalStatus(ApprovalStatus.PENDING);

        when(providerProfileService.getAuthenticatedProvider("ravi@example.com"))
                .thenReturn(approvedProvider);
        when(providerProfileService.getAuthenticatedProvider("meera@example.com"))
                .thenReturn(pendingProvider);
        when(serviceRepository.save(any(Service.class)))
                .thenAnswer(inv -> inv.getArgument(0));
        when(serviceRepository.saveAndFlush(any(Service.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    private ProviderServiceRequest validRequest(BigDecimal price, int hours, int minutes, Boolean active) {
        ProviderServiceRequest req = new ProviderServiceRequest();
        req.setName("Pipe Inspection");
        req.setCategory("PLUMBING");
        req.setDescription("Checks joints and valves");
        req.setPrice(price);
        req.setDurationHours(hours);
        req.setDurationMinutes(minutes);
        req.setActive(active);
        return req;
    }

    @Test
    void createServiceDefaultsOmittedActiveToFalseAndAllowsZeroPrice() {
        ProviderServiceResponse response = serviceManagement.createService(
                "meera@example.com",
                validRequest(BigDecimal.ZERO, 1, 30, null)
        );

        assertFalse(response.getActive());
        assertEquals(90, response.getDurationMinutes());
        assertEquals(BigDecimal.ZERO, response.getPrice());
        assertEquals("PLUMBING", response.getCategory());
    }

    @Test
    void pendingProviderCannotCreateActiveService() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.createService(
                        "meera@example.com",
                        validRequest(new BigDecimal("499.00"), 1, 0, true)
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(serviceRepository, never()).save(any());
    }

    @Test
    void approvedProviderCanCreateActiveService() {
        ProviderServiceResponse response = serviceManagement.createService(
                "ravi@example.com",
                validRequest(new BigDecimal("499.00"), 0, 45, true)
        );

        assertTrue(response.getActive());
        assertEquals(45, response.getDurationMinutes());
    }

    @Test
    void updateServicePreservesExistingActiveWhenOmittedAndAllowsDeactivation() {
        Service existing = new Service(
                approvedProvider, "Old", ServiceCategory.PLUMBING, "Desc", 60, new BigDecimal("500"), true
        );
        ReflectionTestUtils.setField(existing, "id", 5L);
        when(serviceRepository.findById(5L)).thenReturn(Optional.of(existing));

        // Omitted active -> preserves true
        ProviderServiceResponse updated = serviceManagement.updateService(
                "ravi@example.com",
                5L,
                validRequest(new BigDecimal("0.00"), 1, 15, null)
        );
        assertTrue(updated.getActive());
        assertEquals(75, updated.getDurationMinutes());

        // Explicit active=false -> always allowed for owner
        ProviderServiceResponse deactivated = serviceManagement.updateServiceStatus(
                "ravi@example.com",
                5L,
                new UpdateServiceStatusRequest(false)
        );
        assertFalse(deactivated.getActive());
    }

    @Test
    void crossProviderUpdateIsForbiddenAndMissingServiceIsNotFound() {
        Service other = new Service(
                approvedProvider, "Leak Fix", ServiceCategory.PLUMBING, "Desc", 60, new BigDecimal("500"), false
        );
        ReflectionTestUtils.setField(other, "id", 7L);
        when(serviceRepository.findById(7L)).thenReturn(Optional.of(other));
        when(serviceRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException forbidden = assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.updateServiceStatus(
                        "meera@example.com",
                        7L,
                        new UpdateServiceStatusRequest(false)
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());

        ResponseStatusException notFound = assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.updateServiceStatus(
                        "ravi@example.com",
                        999L,
                        new UpdateServiceStatusRequest(true)
                )
        );
        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());
    }

    @Test
    void pendingProviderCannotActivateOwnDraft() {
        Service draft = new Service(
                pendingProvider, "Draft", ServiceCategory.OTHER, "Desc", 30, new BigDecimal("200"), false
        );
        ReflectionTestUtils.setField(draft, "id", 8L);
        when(serviceRepository.findById(8L)).thenReturn(Optional.of(draft));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.updateServiceStatus(
                        "meera@example.com",
                        8L,
                        new UpdateServiceStatusRequest(true)
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void rejectsInvalidDurationNegativePriceAndInvalidCategory() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.createService(
                        "ravi@example.com",
                        validRequest(new BigDecimal("100"), 0, 0, false)
                )
        ).getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.createService(
                        "ravi@example.com",
                        validRequest(new BigDecimal("100"), 0, 60, false)
                )
        ).getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.createService(
                        "ravi@example.com",
                        validRequest(new BigDecimal("-1.00"), 1, 0, false)
                )
        ).getStatusCode());

        ProviderServiceRequest badCat = validRequest(new BigDecimal("100"), 1, 0, false);
        badCat.setCategory("INVALID");
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> serviceManagement.createService("ravi@example.com", badCat)
        ).getStatusCode());
    }
}
