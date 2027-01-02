package com.serveease.backend.controller;

import com.serveease.backend.dto.provider.ProviderProfileResponse;
import com.serveease.backend.dto.provider.ProviderScheduleResponse;
import com.serveease.backend.dto.provider.ProviderServiceRequest;
import com.serveease.backend.dto.provider.ProviderServiceResponse;
import com.serveease.backend.dto.provider.UpdateProviderProfileRequest;
import com.serveease.backend.dto.provider.UpdateProviderScheduleRequest;
import com.serveease.backend.dto.provider.UpdateServiceStatusRequest;
import com.serveease.backend.service.ProviderAvailabilityService;
import com.serveease.backend.service.ProviderProfileService;
import com.serveease.backend.service.ProviderServiceManagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/provider")
@PreAuthorize("hasRole('PROVIDER')")
public class ProviderController {

    private final ProviderProfileService providerProfileService;
    private final ProviderAvailabilityService providerAvailabilityService;
    private final ProviderServiceManagementService providerServiceManagementService;

    public ProviderController(
            ProviderProfileService providerProfileService,
            ProviderAvailabilityService providerAvailabilityService,
            ProviderServiceManagementService providerServiceManagementService) {
        this.providerProfileService = providerProfileService;
        this.providerAvailabilityService = providerAvailabilityService;
        this.providerServiceManagementService = providerServiceManagementService;
    }

    @GetMapping("/profile")
    public ResponseEntity<ProviderProfileResponse> getProfile(
            Authentication authentication) {
        return ResponseEntity.ok(
                providerProfileService.getProfile(requireAuthenticatedEmail(authentication))
        );
    }

    @PutMapping("/profile")
    public ResponseEntity<ProviderProfileResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProviderProfileRequest request) {
        return ResponseEntity.ok(
                providerProfileService.updateProfile(
                        requireAuthenticatedEmail(authentication),
                        request
                )
        );
    }

    @GetMapping("/schedule")
    public ResponseEntity<ProviderScheduleResponse> getSchedule(
            Authentication authentication) {
        return ResponseEntity.ok(
                providerAvailabilityService.getSchedule(
                        requireAuthenticatedEmail(authentication)
                )
        );
    }

    @PutMapping("/schedule")
    public ResponseEntity<ProviderScheduleResponse> updateSchedule(
            Authentication authentication,
            @Valid @RequestBody UpdateProviderScheduleRequest request) {
        return ResponseEntity.ok(
                providerAvailabilityService.updateSchedule(
                        requireAuthenticatedEmail(authentication),
                        request
                )
        );
    }

    @GetMapping("/services")
    public ResponseEntity<List<ProviderServiceResponse>> listMyServices(
            Authentication authentication) {
        return ResponseEntity.ok(
                providerServiceManagementService.listMyServices(
                        requireAuthenticatedEmail(authentication)
                )
        );
    }

    @PostMapping("/services")
    public ResponseEntity<ProviderServiceResponse> createService(
            Authentication authentication,
            @Valid @RequestBody ProviderServiceRequest request) {
        ProviderServiceResponse created =
                providerServiceManagementService.createService(
                        requireAuthenticatedEmail(authentication),
                        request
                );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/services/{id}")
    public ResponseEntity<ProviderServiceResponse> updateService(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ProviderServiceRequest request) {
        return ResponseEntity.ok(
                providerServiceManagementService.updateService(
                        requireAuthenticatedEmail(authentication),
                        id,
                        request
                )
        );
    }

    @PatchMapping("/services/{id}/status")
    public ResponseEntity<ProviderServiceResponse> updateServiceStatus(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateServiceStatusRequest request) {
        return ResponseEntity.ok(
                providerServiceManagementService.updateServiceStatus(
                        requireAuthenticatedEmail(authentication),
                        id,
                        request
                )
        );
    }

    private String requireAuthenticatedEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required"
            );
        }
        return authentication.getName();
    }
}
