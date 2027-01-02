package com.serveease.backend.controller;

import com.serveease.backend.dto.complaint.ComplaintResponse;
import com.serveease.backend.dto.complaint.CreateComplaintRequest;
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
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ComplaintResponse> createComplaint(
            Authentication authentication,
            @Valid @RequestBody CreateComplaintRequest request) {
        ComplaintResponse created = complaintService.createComplaint(
                requireEmail(authentication),
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<ComplaintResponse>> listMyComplaints(
            Authentication authentication) {
        return ResponseEntity.ok(
                complaintService.listMyComplaints(requireEmail(authentication))
        );
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<ComplaintResponse> getComplaintById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                complaintService.getComplaintById(requireEmail(authentication), id)
        );
    }

    private String requireEmail(Authentication authentication) {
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
