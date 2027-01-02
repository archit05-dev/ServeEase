package com.serveease.backend.repository;

import com.serveease.backend.entity.Complaint;
import com.serveease.backend.entity.ComplaintCategory;
import com.serveease.backend.entity.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ComplaintRepository
        extends JpaRepository<Complaint, Long> {

    Optional<Complaint> findByBooking_Id(Long bookingId);

    boolean existsByBooking_Id(Long bookingId);

    List<Complaint> findByStatus(ComplaintStatus status);

    @Query(
            "SELECT c FROM Complaint c " +
            "JOIN FETCH c.booking b " +
            "JOIN FETCH b.customer cust " +
            "JOIN FETCH b.service s " +
            "JOIN FETCH s.providerProfile pp " +
            "LEFT JOIN FETCH c.reviewedByAdmin adm " +
            "WHERE cust.id = :customerId " +
            "ORDER BY c.createdAt DESC, c.id DESC"
    )
    List<Complaint> findByCustomerIdWithDetails(@Param("customerId") Long customerId);

    @Query(
            "SELECT c FROM Complaint c " +
            "JOIN FETCH c.booking b " +
            "JOIN FETCH b.customer cust " +
            "JOIN FETCH b.service s " +
            "JOIN FETCH s.providerProfile pp " +
            "LEFT JOIN FETCH c.reviewedByAdmin adm " +
            "WHERE c.id = :id"
    )
    Optional<Complaint> findByIdWithDetails(@Param("id") Long id);

    @Query(
            "SELECT c FROM Complaint c " +
            "JOIN FETCH c.booking b " +
            "JOIN FETCH b.customer cust " +
            "JOIN FETCH b.service s " +
            "JOIN FETCH s.providerProfile pp " +
            "LEFT JOIN FETCH c.reviewedByAdmin adm " +
            "WHERE b.id = :bookingId"
    )
    Optional<Complaint> findByBookingIdWithDetails(@Param("bookingId") Long bookingId);

    @Query(
            value = "SELECT c FROM Complaint c " +
                    "JOIN FETCH c.booking b " +
                    "JOIN FETCH b.customer cust " +
                    "JOIN FETCH b.service s " +
                    "JOIN FETCH s.providerProfile pp " +
                    "LEFT JOIN FETCH c.reviewedByAdmin adm",
            countQuery = "SELECT COUNT(c) FROM Complaint c"
    )
    Page<Complaint> findAdminAll(Pageable pageable);

    @Query(
            value = "SELECT c FROM Complaint c " +
                    "JOIN FETCH c.booking b " +
                    "JOIN FETCH b.customer cust " +
                    "JOIN FETCH b.service s " +
                    "JOIN FETCH s.providerProfile pp " +
                    "LEFT JOIN FETCH c.reviewedByAdmin adm " +
                    "WHERE c.status = :status",
            countQuery = "SELECT COUNT(c) FROM Complaint c WHERE c.status = :status"
    )
    Page<Complaint> findAdminByStatus(
            @Param("status") ComplaintStatus status,
            Pageable pageable
    );

    @Query(
            value = "SELECT c FROM Complaint c " +
                    "JOIN FETCH c.booking b " +
                    "JOIN FETCH b.customer cust " +
                    "JOIN FETCH b.service s " +
                    "JOIN FETCH s.providerProfile pp " +
                    "LEFT JOIN FETCH c.reviewedByAdmin adm " +
                    "WHERE c.category = :category",
            countQuery = "SELECT COUNT(c) FROM Complaint c WHERE c.category = :category"
    )
    Page<Complaint> findAdminByCategory(
            @Param("category") ComplaintCategory category,
            Pageable pageable
    );

    @Query(
            value = "SELECT c FROM Complaint c " +
                    "JOIN FETCH c.booking b " +
                    "JOIN FETCH b.customer cust " +
                    "JOIN FETCH b.service s " +
                    "JOIN FETCH s.providerProfile pp " +
                    "LEFT JOIN FETCH c.reviewedByAdmin adm " +
                    "WHERE c.status = :status AND c.category = :category",
            countQuery = "SELECT COUNT(c) FROM Complaint c " +
                    "WHERE c.status = :status AND c.category = :category"
    )
    Page<Complaint> findAdminByStatusAndCategory(
            @Param("status") ComplaintStatus status,
            @Param("category") ComplaintCategory category,
            Pageable pageable
    );
}
