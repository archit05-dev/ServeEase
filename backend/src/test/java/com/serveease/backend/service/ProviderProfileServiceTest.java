package com.serveease.backend.service;

import com.serveease.backend.dto.provider.ProviderProfileResponse;
import com.serveease.backend.dto.provider.UpdateProviderProfileRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.ProviderProfileRepository;
import com.serveease.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ProviderProfileServiceTest {

    private UserRepository userRepository;
    private ProviderProfileRepository providerProfileRepository;
    private ProviderProfileService providerProfileService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        providerProfileRepository = mock(ProviderProfileRepository.class);
        providerProfileService = new ProviderProfileService(
                userRepository,
                providerProfileRepository
        );
    }

    private User buildUser(Long id, String email, Role role) {
        User user = new User("Ravi", email, "9876543210", "hashed-pw", role);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    private ProviderProfile buildProfile(Long id, User user, ApprovalStatus status) {
        ProviderProfile profile = new ProviderProfile(user);
        ReflectionTestUtils.setField(profile, "id", id);
        profile.setApprovalStatus(status);
        profile.setBusinessName("Old Name");
        return profile;
    }

    @Test
    void getProfileReturnsAuthenticatedProviderProfile() {
        User user = buildUser(1L, "ravi@example.com", Role.PROVIDER);
        ProviderProfile profile = buildProfile(10L, user, ApprovalStatus.PENDING);

        when(userRepository.findByEmail("ravi@example.com")).thenReturn(Optional.of(user));
        when(providerProfileRepository.findByUser_Id(1L)).thenReturn(Optional.of(profile));

        ProviderProfileResponse response = providerProfileService.getProfile("ravi@example.com");

        assertEquals(10L, response.getId());
        assertEquals("Old Name", response.getBusinessName());
        assertEquals("PENDING", response.getApprovalStatus());
    }

    @Test
    void updateProfileUpdatesAllowedFieldsAndPreservesApprovalStatus() {
        User user = buildUser(1L, "ravi@example.com", Role.PROVIDER);
        ProviderProfile profile = buildProfile(10L, user, ApprovalStatus.PENDING);

        when(userRepository.findByEmail("ravi@example.com")).thenReturn(Optional.of(user));
        when(providerProfileRepository.findByUser_Id(1L)).thenReturn(Optional.of(profile));
        when(providerProfileRepository.saveAndFlush(any(ProviderProfile.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        UpdateProviderProfileRequest request = new UpdateProviderProfileRequest();
        request.setBusinessName("  ClearFlow Plumbing  ");
        request.setDescription("  Licensed pros  ");
        request.setAddress("   ");

        ProviderProfileResponse response =
                providerProfileService.updateProfile("ravi@example.com", request);

        assertEquals("ClearFlow Plumbing", response.getBusinessName());
        assertEquals("Licensed pros", response.getDescription());
        assertNull(response.getAddress());
        assertEquals("PENDING", response.getApprovalStatus());
    }

    @Test
    void rejectsNonProviderRole() {
        User customer = buildUser(2L, "asha@example.com", Role.CUSTOMER);
        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(customer));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> providerProfileService.getProfile("asha@example.com")
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void returnsNotFoundWhenProfileMissing() {
        User user = buildUser(3L, "new@example.com", Role.PROVIDER);
        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.of(user));
        when(providerProfileRepository.findByUser_Id(3L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> providerProfileService.getProfile("new@example.com")
        );
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
