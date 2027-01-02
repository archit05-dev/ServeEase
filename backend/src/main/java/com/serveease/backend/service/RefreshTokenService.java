package com.serveease.backend.service;

import com.serveease.backend.entity.RefreshToken;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.RefreshTokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class RefreshTokenService {

    private static final Logger log =
            LoggerFactory.getLogger(RefreshTokenService.class);
    private static final int TOKEN_BYTE_LENGTH = 32;
    private static final String COOKIE_PATH = "/api/auth";

    private final RefreshTokenRepository refreshTokenRepository;
    private final SecureRandom secureRandom = new SecureRandom();
    private final long refreshTokenExpirationMs;
    private final String cookieName;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            @Value("${jwt.refresh-token-expiration}") long refreshTokenExpirationMs,
            @Value("${jwt.refresh-cookie-name}") String cookieName,
            @Value("${jwt.refresh-cookie-secure}") boolean cookieSecure,
            @Value("${jwt.refresh-cookie-same-site}") String cookieSameSite) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.refreshTokenExpirationMs = refreshTokenExpirationMs;
        this.cookieName = cookieName;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
    }

    public String getCookieName() {
        return cookieName;
    }

    @Transactional
    public String createRefreshToken(User user) {
        String rawToken = generateRawToken();
        String tokenHash = hashToken(rawToken);
        LocalDateTime expiresAt = LocalDateTime.now()
                .plus(Duration.ofMillis(refreshTokenExpirationMs));

        RefreshToken entity = new RefreshToken(user, tokenHash, expiresAt);
        refreshTokenRepository.save(entity);

        return rawToken;
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public RotatedToken rotateRefreshToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank() || rawToken.length() > 256) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or missing refresh token"
            );
        }

        String tokenHash = hashToken(rawToken.trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHashForUpdate(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"
                ));

        LocalDateTime now = LocalDateTime.now();

        // Reuse of a revoked token invalidates all stored refresh tokens for this user.
        if (existing.getRevokedAt() != null) {
            log.warn("Revoked refresh token reuse detected for user id={}",
                    existing.getUser().getId());
            refreshTokenRepository.deleteByUser_Id(existing.getUser().getId());
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token has been revoked"
            );
        }

        if (existing.getExpiresAt().isBefore(now)) {
            existing.setRevokedAt(now);
            refreshTokenRepository.save(existing);
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token has expired"
            );
        }

        // Revoke the old token and issue a replacement atomically.
        existing.setRevokedAt(now);
        refreshTokenRepository.save(existing);

        User user = existing.getUser();
        String newRawToken = createRefreshToken(user);

        return new RotatedToken(user, newRawToken);
    }

    @Transactional
    public void revokeRefreshToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank() || rawToken.length() > 256) {
            return;
        }

        String tokenHash = hashToken(rawToken.trim());
        Optional<RefreshToken> found =
                refreshTokenRepository.findByTokenHashForUpdate(tokenHash);

        if (found.isPresent()) {
            RefreshToken existing = found.get();
            if (existing.getRevokedAt() == null) {
                existing.setRevokedAt(LocalDateTime.now());
                refreshTokenRepository.save(existing);
            }
        }
    }

    public ResponseCookie buildRefreshCookie(String rawToken) {
        return ResponseCookie.from(cookieName, rawToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path(COOKIE_PATH)
                .maxAge(Duration.ofMillis(refreshTokenExpirationMs))
                .build();
    }

    public ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from(cookieName, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path(COOKIE_PATH)
                .maxAge(Duration.ZERO)
                .build();
    }

    private String generateRawToken() {
        byte[] bytes = new byte[TOKEN_BYTE_LENGTH];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    public static class RotatedToken {
        private final User user;
        private final String rawRefreshToken;

        public RotatedToken(User user, String rawRefreshToken) {
            this.user = user;
            this.rawRefreshToken = rawRefreshToken;
        }

        public User getUser() {
            return user;
        }

        public String getRawRefreshToken() {
            return rawRefreshToken;
        }
    }
}
