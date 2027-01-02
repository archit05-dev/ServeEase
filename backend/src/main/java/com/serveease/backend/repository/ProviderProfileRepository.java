package com.serveease.backend.repository;

import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.ProviderProfile;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProviderProfileRepository
        extends JpaRepository<ProviderProfile, Long> {

    Optional<ProviderProfile> findByUser_Id(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM ProviderProfile p WHERE p.id = :id")
    Optional<ProviderProfile> findByIdForUpdate(@Param("id") Long id);

    @Query(
            value = "SELECT p FROM ProviderProfile p JOIN FETCH p.user",
            countQuery = "SELECT COUNT(p) FROM ProviderProfile p"
    )
    Page<ProviderProfile> findAdminAll(Pageable pageable);

    @Query(
            value = "SELECT p FROM ProviderProfile p JOIN FETCH p.user " +
                    "WHERE p.approvalStatus = :status",
            countQuery = "SELECT COUNT(p) FROM ProviderProfile p " +
                    "WHERE p.approvalStatus = :status"
    )
    Page<ProviderProfile> findAdminByApprovalStatus(
            @Param("status") ApprovalStatus status,
            Pageable pageable
    );

    @Query("SELECT p FROM ProviderProfile p JOIN FETCH p.user WHERE p.id = :id")
    Optional<ProviderProfile> findByIdWithUser(@Param("id") Long id);
}
