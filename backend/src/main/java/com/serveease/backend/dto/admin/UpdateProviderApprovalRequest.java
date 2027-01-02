package com.serveease.backend.dto.admin;

import com.serveease.backend.entity.ApprovalStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateProviderApprovalRequest {

    @NotNull(message = "Approval status is required")
    private ApprovalStatus approvalStatus;

    public UpdateProviderApprovalRequest() {
    }

    public UpdateProviderApprovalRequest(ApprovalStatus approvalStatus) {
        this.approvalStatus = approvalStatus;
    }

    public ApprovalStatus getApprovalStatus() {
        return approvalStatus;
    }

    public void setApprovalStatus(ApprovalStatus approvalStatus) {
        this.approvalStatus = approvalStatus;
    }
}
