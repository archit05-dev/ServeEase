package com.serveease.backend.service;

import com.serveease.backend.dto.common.PagedResponse;
import com.serveease.backend.dto.service.PublicServiceResponse;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.ServiceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class PublicServiceDiscoveryServiceTest {

    private ServiceRepository serviceRepository;
    private PublicServiceDiscoveryService discoveryService;

    @BeforeEach
    void setUp() {
        serviceRepository = mock(ServiceRepository.class);
        discoveryService = new PublicServiceDiscoveryService(serviceRepository);
    }

    private Service buildService(Long id, String name, ServiceCategory category) {
        User user = new User("Ravi", "ravi@example.com", "9876543210", "hashed-pw", Role.PROVIDER);
        ProviderProfile provider = new ProviderProfile(user);
        ReflectionTestUtils.setField(provider, "id", 10L);
        provider.setBusinessName("ClearFlow Plumbing");
        provider.setDescription("Licensed plumbing pros");
        provider.setAddress("Bengaluru");
        provider.setApprovalStatus(ApprovalStatus.APPROVED);

        Service service = ReflectionTestUtils.invokeMethod(
                new org.springframework.objenesis.ObjenesisStd().newInstance(Service.class),
                "getId"
        ) == null ? new org.springframework.objenesis.ObjenesisStd().newInstance(Service.class) : null;
        ReflectionTestUtils.setField(service, "id", id);
        service.setProviderProfile(provider);
        service.setName(name);
        service.setCategory(category);
        service.setDescription("Thorough leak inspection and repair");
        service.setDurationMinutes(60);
        service.setPrice(new BigDecimal("599.00"));
        service.setActive(true);
        ReflectionTestUtils.setField(service, "createdAt", LocalDateTime.of(2027, 1, 1, 10, 0));
        return service;
    }

    @Test
    void listServicesWithoutFiltersUsesApprovedAndNewestFirstSort() {
        Service sample = buildService(1L, "Pipe Leak Repair", ServiceCategory.PLUMBING);
        Page<Service> page = new PageImpl<>(List.of(sample));
        when(serviceRepository.findPublicAll(eq(ApprovalStatus.APPROVED), any(Pageable.class)))
                .thenReturn(page);

        PagedResponse<PublicServiceResponse> response =
                discoveryService.listServices(null, null, 0, 12);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(serviceRepository).findPublicAll(eq(ApprovalStatus.APPROVED), pageableCaptor.capture());

        Pageable used = pageableCaptor.getValue();
        assertEquals(0, used.getPageNumber());
        assertEquals(12, used.getPageSize());
        assertEquals(Sort.Direction.DESC, used.getSort().getOrderFor("createdAt").getDirection());
        assertEquals(Sort.Direction.DESC, used.getSort().getOrderFor("id").getDirection());

        assertEquals(1, response.getContent().size());
        PublicServiceResponse dto = response.getContent().get(0);
        assertEquals("Pipe Leak Repair", dto.getName());
        assertEquals("PLUMBING", dto.getCategory());
        assertEquals("ClearFlow Plumbing", dto.getProvider().getBusinessName());
        assertEquals("Bengaluru", dto.getProvider().getAddress());
    }

    @Test
    void listServicesFiltersByCategoryCaseInsensitively() {
        when(serviceRepository.findPublicByCategory(
                eq(ApprovalStatus.APPROVED), eq(ServiceCategory.ELECTRICAL), any(Pageable.class)))
                .thenReturn(Page.empty());

        PagedResponse<PublicServiceResponse> response =
                discoveryService.listServices(" electrical ", "   ", 0, 10);

        assertEquals(0, response.getTotalElements());
        verify(serviceRepository).findPublicByCategory(
                eq(ApprovalStatus.APPROVED), eq(ServiceCategory.ELECTRICAL), any(Pageable.class));
    }

    @Test
    void listServicesFiltersBySearchAndCategory() {
        when(serviceRepository.findPublicByCategoryAndSearch(
                eq(ApprovalStatus.APPROVED),
                eq(ServiceCategory.CLEANING),
                eq("%sofa%"),
                any(Pageable.class)))
                .thenReturn(Page.empty());

        discoveryService.listServices("CLEANING", "  Sofa ", 1, 200);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(serviceRepository).findPublicByCategoryAndSearch(
                eq(ApprovalStatus.APPROVED),
                eq(ServiceCategory.CLEANING),
                eq("%sofa%"),
                pageableCaptor.capture()
        );
        // Max page size capped at 50
        assertEquals(PublicServiceDiscoveryService.MAX_PAGE_SIZE, pageableCaptor.getValue().getPageSize());
        assertEquals(1, pageableCaptor.getValue().getPageNumber());
    }

    @Test
    void listServicesFiltersBySearchOnly() {
        when(serviceRepository.findPublicBySearch(
                eq(ApprovalStatus.APPROVED), eq("%leak%"), any(Pageable.class)))
                .thenReturn(Page.empty());

        discoveryService.listServices(null, "LEAK", 0, 5);

        verify(serviceRepository).findPublicBySearch(
                eq(ApprovalStatus.APPROVED), eq("%leak%"), any(Pageable.class));
    }

    @Test
    void listServicesRejectsInvalidCategoryAndPagination() {
        ResponseStatusException badCat = assertThrows(
                ResponseStatusException.class,
                () -> discoveryService.listServices("GARDENING", null, 0, 12)
        );
        assertEquals(HttpStatus.BAD_REQUEST, badCat.getStatusCode());

        ResponseStatusException badPage = assertThrows(
                ResponseStatusException.class,
                () -> discoveryService.listServices(null, null, -1, 12)
        );
        assertEquals(HttpStatus.BAD_REQUEST, badPage.getStatusCode());

        ResponseStatusException badSize = assertThrows(
                ResponseStatusException.class,
                () -> discoveryService.listServices(null, null, 0, 0)
        );
        assertEquals(HttpStatus.BAD_REQUEST, badSize.getStatusCode());
    }

    @Test
    void getServiceByIdReturnsPublicDetailsForApprovedActiveService() {
        Service sample = buildService(5L, "Pipe Leak Repair", ServiceCategory.PLUMBING);
        when(serviceRepository.findPublicById(5L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.of(sample));

        PublicServiceResponse response = discoveryService.getServiceById(5L);

        assertEquals(5L, response.getId());
        assertEquals(new BigDecimal("599.00"), response.getPrice());
        assertEquals(60, response.getDurationMinutes());
        assertEquals(10L, response.getProvider().getId());
        assertEquals("Licensed plumbing pros", response.getProvider().getDescription());
    }

    @Test
    void getServiceByIdReturnsNotFoundWhenMissingInactiveOrUnapproved() {
        when(serviceRepository.findPublicById(99L, ApprovalStatus.APPROVED))
                .thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> discoveryService.getServiceById(99L)
        );
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
