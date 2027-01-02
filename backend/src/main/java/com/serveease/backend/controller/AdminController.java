package com.serveease.backend.controller;

import com.serveease.backend.dto.admin.AdminProviderResponse;
import com.serveease.backend.dto.admin.AdminServiceResponse;
import com.serveease.backend.dto.admin.UpdateProviderApprovalRequest;
import com.serveease.backend.dto.auth.UserProfileResponse;
import com.serveease.backend.dto.booking.BookingResponse;
import com.serveease.backend.dto.common.PagedResponse;
import com.serveease.backend.dto.complaint.ComplaintResponse;
import com.serveease.backend.dto.complaint.UpdateComplaintStatusRequest;
import com.serveease.backend.service.AdminService;
import com.serveease.backend.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final ComplaintService complaintService;

    public AdminController(
            AdminService adminService,
            ComplaintService complaintService) {
        this.adminService = adminService;
        this.complaintService = complaintService;
    }

    // --- Providers ---

    @GetMapping("/providers")
    public ResponseEntity<PagedResponse<AdminProviderResponse>> listProviders(
            Authentication authentication,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                adminService.listProviders(requireEmail(authentication), status, page, size)
        );
    }

    @GetMapping("/providers/{id}")
    public ResponseEntity<AdminProviderResponse> getProviderById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminService.getProviderById(requireEmail(authentication), id)
        );
    }

    @PatchMapping("/providers/{id}/approval")
    public ResponseEntity<AdminProviderResponse> updateProviderApproval(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateProviderApprovalRequest request) {
        return ResponseEntity.ok(
                adminService.updateProviderApproval(requireEmail(authentication), id, request)
        );
    }

    // --- Users ---

    @GetMapping("/users")
    public ResponseEntity<PagedResponse<UserProfileResponse>> listUsers(
            Authentication authentication,
            @RequestParam(required = false) String role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                adminService.listUsers(requireEmail(authentication), role, page, size)
        );
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<UserProfileResponse> getUserById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminService.getUserById(requireEmail(authentication), id)
        );
    }

    // --- Services ---

    @GetMapping("/services")
    public ResponseEntity<PagedResponse<AdminServiceResponse>> listServices(
            Authentication authentication,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String approvalStatus,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                adminService.listServices(
                        requireEmail(authentication), category, approvalStatus, page, size
                )
        );
    }

    @GetMapping("/services/{id}")
    public ResponseEntity<AdminServiceResponse> getServiceById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminService.getServiceById(requireEmail(authentication), id)
        );
    }

    // --- Bookings ---

    @GetMapping("/bookings")
    public ResponseEntity<PagedResponse<BookingResponse>> listBookings(
            Authentication authentication,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                adminService.listBookings(requireEmail(authentication), status, page, size)
        );
    }

    @GetMapping("/bookings/{id}")
    public ResponseEntity<BookingResponse> getBookingById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminService.getBookingById(requireEmail(authentication), id)
        );
    }

    // --- Complaints ---

    @GetMapping("/complaints")
    public ResponseEntity<PagedResponse<ComplaintResponse>> listComplaints(
            Authentication authentication,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(
                complaintService.listAdminComplaints(
                        requireEmail(authentication), status, category, page, size
                )
        );
    }

    @GetMapping("/complaints/{id}")
    public ResponseEntity<ComplaintResponse> getComplaintById(
            Authentication authentication,
            @PathVariable Long id) {
        return ResponseEntity.ok(
                complaintService.getAdminComplaintById(requireEmail(authentication), id)
        );
    }

    @PatchMapping("/complaints/{id}/status")
    public ResponseEntity<ComplaintResponse> updateComplaintStatus(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateComplaintStatusRequest request) {
        return ResponseEntity.ok(
                complaintService.updateComplaintStatusByAdmin(
                        requireEmail(authentication), id, request
                )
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
