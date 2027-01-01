package com.serveease.backend.service;

import com.serveease.backend.dto.common.PagedResponse;
import com.serveease.backend.dto.service.PublicProviderSummaryResponse;
import com.serveease.backend.dto.service.PublicServiceResponse;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.repository.ServiceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.stereotype.Service
@Transactional(readOnly = true)
public class PublicServiceDiscoveryService {

    public static final int DEFAULT_PAGE_SIZE = 12;
    public static final int MAX_PAGE_SIZE = 50;

    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.desc("createdAt"),
            Sort.Order.desc("id")
    );

    private final ServiceRepository serviceRepository;

    public PublicServiceDiscoveryService(ServiceRepository serviceRepository) {
        this.serviceRepository = serviceRepository;
    }

    public PagedResponse<PublicServiceResponse> listServices(
            String categoryParam,
            String searchParam,
            int page,
            int size) {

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

        int boundedSize = Math.min(size, MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(page, boundedSize, DEFAULT_SORT);

        ServiceCategory category = parseCategory(categoryParam);
        String searchPattern = normalizeSearchPattern(searchParam);

        Page<Service> resultPage;
        if (category != null && searchPattern != null) {
            resultPage = serviceRepository.findPublicByCategoryAndSearch(
                    ApprovalStatus.APPROVED, category, searchPattern, pageable
            );
        } else if (category != null) {
            resultPage = serviceRepository.findPublicByCategory(
                    ApprovalStatus.APPROVED, category, pageable
            );
        } else if (searchPattern != null) {
            resultPage = serviceRepository.findPublicBySearch(
                    ApprovalStatus.APPROVED, searchPattern, pageable
            );
        } else {
            resultPage = serviceRepository.findPublicAll(
                    ApprovalStatus.APPROVED, pageable
            );
        }

        Page<PublicServiceResponse> mappedPage =
                resultPage.map(this::toPublicResponse);

        return PagedResponse.from(mappedPage);
    }

    public PublicServiceResponse getServiceById(Long id) {
        if (id == null || id <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Service not found"
            );
        }

        Service service = serviceRepository
                .findPublicById(id, ApprovalStatus.APPROVED)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service not found"
                ));

        return toPublicResponse(service);
    }

    private ServiceCategory parseCategory(String rawCategory) {
        if (rawCategory == null || rawCategory.isBlank()) {
            return null;
        }

        try {
            return ServiceCategory.valueOf(rawCategory.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid service category. Allowed values: PLUMBING, ELECTRICAL, CLEANING, OTHER"
            );
        }
    }

    private String normalizeSearchPattern(String rawSearch) {
        if (rawSearch == null || rawSearch.isBlank()) {
            return null;
        }
        return "%" + rawSearch.trim().toLowerCase() + "%";
    }

    private PublicServiceResponse toPublicResponse(Service service) {
        ProviderProfile provider = service.getProviderProfile();
        PublicProviderSummaryResponse providerSummary =
                new PublicProviderSummaryResponse(
                        provider.getId(),
                        provider.getBusinessName(),
                        provider.getDescription(),
                        provider.getAddress()
                );

        return new PublicServiceResponse(
                service.getId(),
                service.getName(),
                service.getCategory().name(),
                service.getDescription(),
                service.getDurationMinutes(),
                service.getPrice(),
                service.getCreatedAt(),
                providerSummary
        );
    }
}
