package com.serveease.backend.service;

import com.serveease.backend.dto.provider.ProviderProfileResponse;
import com.serveease.backend.dto.provider.UpdateProviderProfileRequest;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.ProviderProfileRepository;
import com.serveease.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProviderProfileService {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerProfileRepository;

    public ProviderProfileService(
            UserRepository userRepository,
            ProviderProfileRepository providerProfileRepository) {
        this.userRepository = userRepository;
        this.providerProfileRepository = providerProfileRepository;
    }

    @Transactional(readOnly = true)
    public ProviderProfile getAuthenticatedProvider(String email) {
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

        if (user.getRole() != Role.PROVIDER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Provider account is required"
            );
        }

        return providerProfileRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Provider profile not found"
                ));
    }

    @Transactional(readOnly = true)
    public ProviderProfileResponse getProfile(String authenticatedEmail) {
        ProviderProfile profile = getAuthenticatedProvider(authenticatedEmail);
        return toResponse(profile);
    }

    @Transactional
    public ProviderProfileResponse updateProfile(
            String authenticatedEmail,
            UpdateProviderProfileRequest request) {
        ProviderProfile profile = getAuthenticatedProvider(authenticatedEmail);

        profile.setBusinessName(request.getBusinessName().trim());
        profile.setDescription(trimToNull(request.getDescription()));
        profile.setAddress(trimToNull(request.getAddress()));
        // approvalStatus is intentionally never editable by providers.

        ProviderProfile saved = providerProfileRepository.saveAndFlush(profile);
        return toResponse(saved);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private ProviderProfileResponse toResponse(ProviderProfile profile) {
        return new ProviderProfileResponse(
                profile.getId(),
                profile.getBusinessName(),
                profile.getDescription(),
                profile.getAddress(),
                profile.getApprovalStatus().name(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
}
