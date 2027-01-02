package com.serveease.backend.security;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.security.SecurityException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JwtAuthenticationFilterTest {

    private JwtService jwtService;
    private CustomUserDetailsService userDetailsService;
    private JwtAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        jwtService = mock(JwtService.class);
        userDetailsService = mock(CustomUserDetailsService.class);
        filter = new JwtAuthenticationFilter(jwtService, userDetailsService);
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private MockHttpServletRequest requestWithBearer(String token) {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/auth/me");
        if (token != null) {
            req.addHeader("Authorization", "Bearer " + token);
        }
        return req;
    }

    @Test
    void missingAuthorizationHeaderLeavesContextEmpty() throws Exception {
        MockFilterChain chain = new MockFilterChain();
        filter.doFilter(new MockHttpServletRequest("GET", "/api/auth/me"), new MockHttpServletResponse(), chain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verifyNoInteractions(jwtService);
    }

    @Test
    void expiredTokenClearsContextAndDoesNotAuthenticate() throws Exception {
        seedStaleContext();
        when(jwtService.extractUsername("expired-token"))
                .thenThrow(new ExpiredJwtException(null, null, "expired"));

        filter.doFilter(requestWithBearer("expired-token"), new MockHttpServletResponse(), new MockFilterChain());

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void malformedTokenClearsContextAndDoesNotAuthenticate() throws Exception {
        seedStaleContext();
        when(jwtService.extractUsername("bad-token"))
                .thenThrow(new MalformedJwtException("malformed"));

        filter.doFilter(requestWithBearer("bad-token"), new MockHttpServletResponse(), new MockFilterChain());

        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void invalidSignatureAndUnsupportedTokenClearContext() throws Exception {
        seedStaleContext();
        when(jwtService.extractUsername("sig-token"))
                .thenThrow(new SecurityException("bad signature"));
        filter.doFilter(requestWithBearer("sig-token"), new MockHttpServletResponse(), new MockFilterChain());
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        seedStaleContext();
        when(jwtService.extractUsername("unsup-token"))
                .thenThrow(new UnsupportedJwtException("unsupported"));
        filter.doFilter(requestWithBearer("unsup-token"), new MockHttpServletResponse(), new MockFilterChain());
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void validTokenAuthenticatesUser() throws Exception {
        UserDetails details = new User(
                "asha@example.com", "hashed", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER"))
        );
        when(jwtService.extractUsername("valid-token")).thenReturn("asha@example.com");
        when(userDetailsService.loadUserByUsername("asha@example.com")).thenReturn(details);
        when(jwtService.isTokenValid("valid-token", "asha@example.com")).thenReturn(true);

        filter.doFilter(requestWithBearer("valid-token"), new MockHttpServletResponse(), new MockFilterChain());

        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals("asha@example.com", SecurityContextHolder.getContext().getAuthentication().getName());
    }

    private void seedStaleContext() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("stale@example.com", null, List.of())
        );
    }
}
