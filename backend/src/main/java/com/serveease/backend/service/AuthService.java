package com.serveease.backend.service;

import com.serveease.backend.dto.auth.AuthResponse;
import com.serveease.backend.dto.auth.LoginRequest;
import com.serveease.backend.dto.auth.RegisterRequest;
import com.serveease.backend.dto.auth.UserProfileResponse;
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
    private final RefreshTokenService refreshTokenService;

    public AuthService(
            UserRepository userRepository,
            ProviderProfileRepository providerProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService) {

        this.userRepository = userRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    @Transactional
    public AuthResult register(RegisterRequest request) {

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

        String refreshToken = refreshTokenService.createRefreshToken(savedUser);
        return new AuthResult(buildAuthResponse(savedUser), refreshToken);
    }

    @Transactional
    public AuthResult login(LoginRequest request) {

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

        String refreshToken = refreshTokenService.createRefreshToken(user);
        return new AuthResult(buildAuthResponse(user), refreshToken);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResult refresh(String rawRefreshToken) {
        RefreshTokenService.RotatedToken rotated =
                refreshTokenService.rotateRefreshToken(rawRefreshToken);

        User user = rotated.getUser();
        return new AuthResult(
                buildAuthResponse(user),
                rotated.getRawRefreshToken()
        );
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenService.revokeRefreshToken(rawRefreshToken);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUserProfile(String email) {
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

        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().name(),
                user.getCreatedAt()
        );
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

    public static class AuthResult {
        private final AuthResponse response;
        private final String rawRefreshToken;

        public AuthResult(AuthResponse response, String rawRefreshToken) {
            this.response = response;
            this.rawRefreshToken = rawRefreshToken;
        }

        public AuthResponse getResponse() {
            return response;
        }

        public String getRawRefreshToken() {
            return rawRefreshToken;
        }
    }
}
