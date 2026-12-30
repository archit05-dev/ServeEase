package com.serveease.backend.repository;

import com.serveease.backend.entity.Complaint;
import com.serveease.backend.entity.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ComplaintRepository
        extends JpaRepository<Complaint, Long> {

    Optional<Complaint> findByBooking_Id(Long bookingId);

    List<Complaint> findByStatus(ComplaintStatus status);
}