package com.serveease.backend.service;

import com.serveease.backend.entity.RefreshToken;
import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.RefreshTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RefreshTokenServiceTest {

    private RefreshTokenRepository repository;
    private RefreshTokenService service;
    private User user;

    @BeforeEach
    void setUp() {
        repository = mock(RefreshTokenRepository.class);
        service = new RefreshTokenService(
                repository,
                604800000L,
                "serveease_refresh_token",
                false,
                "Lax"
        );
        user = new User("Asha", "asha@example.com", "9876543210", "pw-hash", Role.CUSTOMER);
        ReflectionTestUtils.setField(user, "id", 1L);
    }

    private String sha256(String raw) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void normalRefreshRevokesOldTokenAndIssuesNewHashedToken() throws Exception {
        String oldRaw = "initial-raw-token";
        String oldHash = sha256(oldRaw);
        RefreshToken existing = new RefreshToken(user, oldHash, LocalDateTime.now().plusDays(7));

        when(repository.findByTokenHashForUpdate(oldHash)).thenReturn(Optional.of(existing));
        when(repository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshTokenService.RotatedToken rotated = service.rotateRefreshToken(oldRaw);

        assertNotNull(existing.getRevokedAt());
        assertNotNull(rotated.getRawRefreshToken());
        assertNotEquals(oldRaw, rotated.getRawRefreshToken());
        verify(repository).findByTokenHashForUpdate(oldHash);
        verify(repository, times(2)).save(any(RefreshToken.class));
    }

    @Test
    void expiredRefreshTokenIsRejectedAndRevoked() throws Exception {
        String raw = "expired-raw-token";
        String hash = sha256(raw);
        RefreshToken expired = new RefreshToken(user, hash, LocalDateTime.now().minusMinutes(5));
        when(repository.findByTokenHashForUpdate(hash)).thenReturn(Optional.of(expired));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.rotateRefreshToken(raw)
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        assertNotNull(expired.getRevokedAt());
        verify(repository).save(expired);
    }

    @Test
    void invalidAndMissingRefreshTokenAreRejected() {
        when(repository.findByTokenHashForUpdate(anyString())).thenReturn(Optional.empty());

        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> service.rotateRefreshToken("")
        ).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(
                ResponseStatusException.class,
                () -> service.rotateRefreshToken("unknown-token")
        ).getStatusCode());
    }

    @Test
    void reusedRevokedTokenIsRejectedAndDeletesAllUserTokens() throws Exception {
        String raw = "revoked-raw-token";
        String hash = sha256(raw);
        RefreshToken revoked = new RefreshToken(user, hash, LocalDateTime.now().plusDays(7));
        revoked.setRevokedAt(LocalDateTime.now().minusMinutes(1));
        when(repository.findByTokenHashForUpdate(hash)).thenReturn(Optional.of(revoked));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.rotateRefreshToken(raw)
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        verify(repository).deleteByUser_Id(1L);
    }

    @Test
    void concurrentRefreshRequestsWithSameTokenAllowOnlyOneSuccess() throws Exception {
        // In-memory store modeling pessimistic row lock (FOR UPDATE) serialization
        Map<String, RefreshToken> store = new ConcurrentHashMap<>();
        Object rowLock = new Object();

        when(repository.save(any(RefreshToken.class))).thenAnswer(inv -> {
            RefreshToken rt = inv.getArgument(0);
            store.put(rt.getTokenHash(), rt);
            return rt;
        });
        when(repository.findByTokenHashForUpdate(anyString())).thenAnswer(inv -> {
            String key = inv.getArgument(0);
            synchronized (rowLock) {
                return Optional.ofNullable(store.get(key));
            }
        });
        doAnswer(inv -> {
            Long uid = inv.getArgument(0);
            store.values().removeIf(rt -> rt.getUser().getId().equals(uid));
            return null;
        }).when(repository).deleteByUser_Id(anyLong());

        String initialRaw = service.createRefreshToken(user);

        // Serialize both calls through the same lock window matching DB row-level FOR UPDATE
        RefreshTokenService lockedService = new RefreshTokenService(
                repository, 604800000L, "serveease_refresh_token", false, "Lax"
        ) {
            @Override
            public RotatedToken rotateRefreshToken(String rawToken) {
                synchronized (rowLock) {
                    return super.rotateRefreshToken(rawToken);
                }
            }
        };

        CountDownLatch startGate = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger(0);
        AtomicInteger failures = new AtomicInteger(0);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Runnable task = () -> {
                try {
                    startGate.await();
                    lockedService.rotateRefreshToken(initialRaw);
                    successes.incrementAndGet();
                } catch (ResponseStatusException ex) {
                    if (ex.getStatusCode() == HttpStatus.UNAUTHORIZED) {
                        failures.incrementAndGet();
                    }
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                }
            };

            Future<?> f1 = pool.submit(task);
            Future<?> f2 = pool.submit(task);
            startGate.countDown();
            f1.get();
            f2.get();
        } finally {
            pool.shutdownNow();
        }

        assertEquals(1, successes.get(), "Exactly one concurrent refresh must succeed");
        assertEquals(1, failures.get(), "The second concurrent refresh must fail with 401");
        // Reuse detection wipes all tokens for the user after the second request sees the revoked token
        assertTrue(store.isEmpty(), "Token store must remain consistent with revoked reuse purged");
    }
}
