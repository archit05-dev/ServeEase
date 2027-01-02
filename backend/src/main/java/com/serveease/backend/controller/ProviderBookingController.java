package com.serveease.backend.controller;

import com.serveease.backend.dto.booking.BookingResponse;
import com.serveease.backend.dto.booking.UpdateBookingStatusRequest;
import com.serveease.backend.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;

@RestController
@RequestMapping("/api/provider/bookings")
@PreAuthorize("hasRole('PROVIDER')")
public class ProviderBookingController {

    private final BookingService bookingService;

    public ProviderBookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping
    public ResponseEntity<List<BookingResponse>> listProviderBookings(
            Authentication authentication) {
        return ResponseEntity.ok(
                bookingService.listProviderBookings(
                        requireAuthenticatedEmail(authentication)
                )
        );
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<BookingResponse> updateBookingStatus(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateBookingStatusRequest request) {
        return ResponseEntity.ok(
                bookingService.updateBookingStatusByProvider(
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
