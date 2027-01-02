package com.serveease.backend.dto.complaint;

import com.serveease.backend.entity.ComplaintStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class UpdateComplaintStatusRequest {

    @NotNull(message = "Complaint status is required")
    private ComplaintStatus status;

    @Size(max = 2000, message = "Admin response must not exceed 2000 characters")
    private String adminResponse;

    public UpdateComplaintStatusRequest() {
    }

    public UpdateComplaintStatusRequest(ComplaintStatus status, String adminResponse) {
        this.status = status;
        this.adminResponse = adminResponse;
    }

    public ComplaintStatus getStatus() {
        return status;
    }

    public void setStatus(ComplaintStatus status) {
        this.status = status;
    }

    public String getAdminResponse() {
        return adminResponse;
    }

    public void setAdminResponse(String adminResponse) {
        this.adminResponse = adminResponse;
    }
}
