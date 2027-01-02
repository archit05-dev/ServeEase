package com.serveease.backend.controller;

import com.serveease.backend.dto.booking.BookingResponse;
import com.serveease.backend.dto.booking.CancelBookingRequest;
import com.serveease.backend.dto.booking.CreateBookingRequest;
import com.serveease.backend.dto.complaint.ComplaintResponse;
import com.serveease.backend.service.BookingService;
import com.serveease.backend.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final ComplaintService complaintService;

    public BookingController(
            BookingService bookingService,
            ComplaintService complaintService) {
        this.bookingService = bookingService;
        this.complaintService = complaintService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<BookingResponse> createBooking(
            Authentication authentication,
            @Valid @RequestBody CreateBookingRequest request) {
        BookingResponse created = bookingService.createBooking(
                requireAuthenticatedEmail(authentication),
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<BookingResponse>> listMyBookings(
            Authentication authentication) {
        return ResponseEntity.ok(
                bookingService.listCustomerBookings(
                        requireAuthenticatedEmail(authentication)
                )
        );
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'PROVIDER', 'ADMIN')")
    public ResponseEntity<BookingResponse> getBookingDetails(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                bookingService.getBookingDetails(
                        requireAuthenticatedEmail(authentication),
                        id
                )
        );
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<BookingResponse> cancelBooking(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) CancelBookingRequest request) {
        return ResponseEntity.ok(
                bookingService.cancelBookingByCustomer(
                        requireAuthenticatedEmail(authentication),
                        id,
                        request
                )
        );
    }

    @GetMapping("/{bookingId}/complaint")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<ComplaintResponse> getComplaintByBookingId(
            Authentication authentication,
            @PathVariable Long bookingId) {
        return ResponseEntity.ok(
                complaintService.getComplaintByBookingId(
                        requireAuthenticatedEmail(authentication),
                        bookingId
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
