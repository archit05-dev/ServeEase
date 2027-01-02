package com.serveease.backend.service;

import com.serveease.backend.dto.provider.ProviderServiceRequest;
import com.serveease.backend.dto.provider.ProviderServiceResponse;
import com.serveease.backend.dto.provider.UpdateServiceStatusRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import com.serveease.backend.repository.ServiceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@org.springframework.stereotype.Service
public class ProviderServiceManagementService {

    private final ProviderProfileService providerProfileService;
    private final ServiceRepository serviceRepository;

    public ProviderServiceManagementService(
            ProviderProfileService providerProfileService,
            ServiceRepository serviceRepository) {
        this.providerProfileService = providerProfileService;
        this.serviceRepository = serviceRepository;
    }

    @Transactional(readOnly = true)
    public List<ProviderServiceResponse> listMyServices(String authenticatedEmail) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        return serviceRepository
                .findByProviderProfile_IdOrderByCreatedAtDescIdDesc(provider.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ProviderServiceResponse createService(
            String authenticatedEmail,
            ProviderServiceRequest request) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        ServiceCategory category = parseCategory(request.getCategory());
        int totalMinutes = validateAndComputeDurationMinutes(
                request.getDurationHours(),
                request.getDurationMinutes()
        );
        validatePrice(request.getPrice());

        // On creation, omitted active defaults to false.
        boolean targetActive = Boolean.TRUE.equals(request.getActive());
        enforceActivationApproval(provider, targetActive);

        Service service = new Service(
                provider,
                request.getName().trim(),
                category,
                trimToNull(request.getDescription()),
                totalMinutes,
                request.getPrice(),
                targetActive
        );

        Service saved = serviceRepository.save(service);
        return toResponse(saved);
    }

    @Transactional
    public ProviderServiceResponse updateService(
            String authenticatedEmail,
            Long serviceId,
            ProviderServiceRequest request) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        Service existing = getOwnedService(provider, serviceId);

        ServiceCategory category = parseCategory(request.getCategory());
        int totalMinutes = validateAndComputeDurationMinutes(
                request.getDurationHours(),
                request.getDurationMinutes()
        );
        validatePrice(request.getPrice());

        // On update, omitted active preserves the existing service activation status.
        boolean targetActive = request.getActive() != null
                ? request.getActive()
                : Boolean.TRUE.equals(existing.getActive());

        // Explicit active=true requires APPROVED; explicit active=false is always allowed for the owner.
        if (Boolean.TRUE.equals(request.getActive())) {
            enforceActivationApproval(provider, true);
        }

        existing.setName(request.getName().trim());
        existing.setCategory(category);
        existing.setDescription(trimToNull(request.getDescription()));
        existing.setDurationMinutes(totalMinutes);
        existing.setPrice(request.getPrice());
        existing.setActive(targetActive);

        Service saved = serviceRepository.saveAndFlush(existing);
        return toResponse(saved);
    }

    @Transactional
    public ProviderServiceResponse updateServiceStatus(
            String authenticatedEmail,
            Long serviceId,
            UpdateServiceStatusRequest request) {
        ProviderProfile provider =
                providerProfileService.getAuthenticatedProvider(authenticatedEmail);

        Service existing = getOwnedService(provider, serviceId);

        boolean targetActive = Boolean.TRUE.equals(request.getActive());
        enforceActivationApproval(provider, targetActive);

        existing.setActive(targetActive);
        Service saved = serviceRepository.saveAndFlush(existing);
        return toResponse(saved);
    }

    private Service getOwnedService(ProviderProfile provider, Long serviceId) {
        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service not found"
                ));

        if (service.getProviderProfile() == null
                || !service.getProviderProfile().getId().equals(provider.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to modify this service"
            );
        }

        return service;
    }

    private void enforceActivationApproval(
            ProviderProfile provider,
            boolean targetActive) {
        if (targetActive && provider.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only approved providers can publish or activate services"
            );
        }
    }

    private ServiceCategory parseCategory(String rawCategory) {
        if (rawCategory == null || rawCategory.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Service category is required"
            );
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

    private int validateAndComputeDurationMinutes(Integer hours, Integer minutes) {
        if (hours == null || hours < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duration hours must be a non-negative whole number"
            );
        }
        if (minutes == null || minutes < 0 || minutes > 59) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duration minutes must be between 0 and 59"
            );
        }
        int totalMinutes = hours * 60 + minutes;
        if (totalMinutes <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Total service duration must be greater than zero"
            );
        }
        return totalMinutes;
    }

    private void validatePrice(BigDecimal price) {
        if (price == null || price.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Price must not be negative"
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

    private ProviderServiceResponse toResponse(Service service) {
        return new ProviderServiceResponse(
                service.getId(),
                service.getName(),
                service.getCategory().name(),
                service.getDescription(),
                service.getDurationMinutes(),
                service.getPrice(),
                service.getActive(),
                service.getCreatedAt(),
                service.getUpdatedAt()
        );
    }
}
