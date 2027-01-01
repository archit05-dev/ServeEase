package com.serveease.backend.controller;

import com.serveease.backend.dto.auth.AuthResponse;
import com.serveease.backend.dto.auth.LoginRequest;
import com.serveease.backend.dto.auth.RegisterRequest;
import com.serveease.backend.dto.auth.UserProfileResponse;
import com.serveease.backend.dto.common.ApiErrorResponse;
import com.serveease.backend.service.AuthService;
import com.serveease.backend.service.RefreshTokenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final RefreshTokenService refreshTokenService;

    public AuthController(
            AuthService authService,
            RefreshTokenService refreshTokenService) {
        this.authService = authService;
        this.refreshTokenService = refreshTokenService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request) {

        AuthService.AuthResult result = authService.register(request);
        ResponseCookie cookie =
                refreshTokenService.buildRefreshCookie(result.getRawRefreshToken());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.getResponse());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request) {

        AuthService.AuthResult result = authService.login(request);
        ResponseCookie cookie =
                refreshTokenService.buildRefreshCookie(result.getRawRefreshToken());

        return ResponseEntity
                .ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.getResponse());
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @CookieValue(name = "${jwt.refresh-cookie-name}", required = false)
            String refreshToken) {

        if (refreshToken == null || refreshToken.isBlank()) {
            ResponseCookie cleared = refreshTokenService.clearRefreshCookie();
            ApiErrorResponse error = new ApiErrorResponse(
                    HttpStatus.UNAUTHORIZED.value(),
                    HttpStatus.UNAUTHORIZED.getReasonPhrase(),
                    "Refresh token is required",
                    "/api/auth/refresh"
            );
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .header(HttpHeaders.SET_COOKIE, cleared.toString())
                    .body(error);
        }

        AuthService.AuthResult result = authService.refresh(refreshToken);
        ResponseCookie cookie =
                refreshTokenService.buildRefreshCookie(result.getRawRefreshToken());

        return ResponseEntity
                .ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.getResponse());
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            @CookieValue(name = "${jwt.refresh-cookie-name}", required = false)
            String refreshToken) {

        authService.logout(refreshToken);
        ResponseCookie cleared = refreshTokenService.clearRefreshCookie();

        return ResponseEntity
                .ok()
                .header(HttpHeaders.SET_COOKIE, cleared.toString())
                .body(Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication is required"
            );
        }

        UserProfileResponse profile =
                authService.getCurrentUserProfile(authentication.getName());

        return ResponseEntity.ok(profile);
    }
}
