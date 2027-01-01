
package com.serveease.backend.service;

import com.serveease.backend.dto.auth.AuthResponse;
import com.serveease.backend.dto.auth.LoginRequest;
import com.serveease.backend.dto.auth.RegisterRequest;
import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.ProviderProfileRepository;
import com.serveease.backend.repository.UserRepository;
import com.serveease.backend.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            ProviderProfileRepository providerProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {

        // Basic input validation.
        if (request.getName() == null || request.getName().isBlank()
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPhone() == null || request.getPhone().isBlank()
                || request.getPassword() == null
                || request.getConfirmPassword() == null
                || request.getRole() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "All registration fields are required"
            );
        }

        String email = request.getEmail().trim().toLowerCase();
        String phone = request.getPhone().replaceAll("[\\s-]", "").trim();

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Passwords do not match"
            );
        }

        if (request.getPassword().length() < 8) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters"
            );
        }

        // Only CUSTOMER and PROVIDER can register publicly.
        Role role;

        try {
            role = Role.valueOf(request.getRole().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid role"
            );
        }

        if (role == Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Admin registration is not allowed"
            );
        }

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        if (userRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Phone number is already registered"
            );
        }

        // Create and save the user.
        User user = new User(
                request.getName().trim(),
                email,
                phone,
                passwordEncoder.encode(request.getPassword()),
                role
        );

        User savedUser = userRepository.save(user);

        // Every provider starts with PENDING approval; onboarding details are collected separately.
        if (role == Role.PROVIDER) {
            ProviderProfile profile = new ProviderProfile(savedUser);
            profile.setApprovalStatus(ApprovalStatus.PENDING);

            providerProfileRepository.save(profile);
        }

        return buildAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {

        if (request.getEmail() == null || request.getEmail().isBlank()
                || request.getPassword() == null
                || request.getPassword().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email and password are required"
            );
        }

        String email = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        return buildAuthResponse(user);
    }

    private AuthResponse buildAuthResponse(User user) {

        String token = jwtService.generateAccessToken(
                user.getEmail(),
                user.getRole().name()
        );

        return new AuthResponse(
                token,
                jwtService.getAccessTokenExpiration(),
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name()
        );
    }
}
