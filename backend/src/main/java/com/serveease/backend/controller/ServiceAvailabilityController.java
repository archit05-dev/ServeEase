package com.serveease.backend.controller;

import com.serveease.backend.dto.booking.ServiceAvailabilityResponse;
import com.serveease.backend.service.BookingAvailabilityService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/services")
public class ServiceAvailabilityController {

    private final BookingAvailabilityService bookingAvailabilityService;

    public ServiceAvailabilityController(
            BookingAvailabilityService bookingAvailabilityService) {
        this.bookingAvailabilityService = bookingAvailabilityService;
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<ServiceAvailabilityResponse> getAvailability(
            @PathVariable Long id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(
                bookingAvailabilityService.getAvailableSlots(id, date)
        );
    }
}
