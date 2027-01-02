package com.serveease.backend.repository;

import com.serveease.backend.entity.ApprovalStatus;
import com.serveease.backend.entity.Service;
import com.serveease.backend.entity.ServiceCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceRepository
        extends JpaRepository<Service, Long> {

    List<Service> findByProviderProfile_Id(Long providerProfileId);

    List<Service> findByProviderProfile_IdOrderByCreatedAtDescIdDesc(Long providerProfileId);

    List<Service> findByActiveTrue();

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus",
            countQuery = "SELECT COUNT(s) FROM Service s JOIN s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus"
    )
    Page<Service> findPublicAll(
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            Pageable pageable
    );

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus " +
                    "AND s.category = :category",
            countQuery = "SELECT COUNT(s) FROM Service s JOIN s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus " +
                    "AND s.category = :category"
    )
    Page<Service> findPublicByCategory(
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            @Param("category") ServiceCategory category,
            Pageable pageable
    );

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus " +
                    "AND LOWER(s.name) LIKE :searchPattern",
            countQuery = "SELECT COUNT(s) FROM Service s JOIN s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus " +
                    "AND LOWER(s.name) LIKE :searchPattern"
    )
    Page<Service> findPublicBySearch(
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus " +
                    "AND s.category = :category " +
                    "AND LOWER(s.name) LIKE :searchPattern",
            countQuery = "SELECT COUNT(s) FROM Service s JOIN s.providerProfile pp " +
                    "WHERE s.active = true AND pp.approvalStatus = :approvalStatus " +
                    "AND s.category = :category " +
                    "AND LOWER(s.name) LIKE :searchPattern"
    )
    Page<Service> findPublicByCategoryAndSearch(
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            @Param("category") ServiceCategory category,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );

    @Query(
            "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
            "WHERE s.id = :id AND s.active = true AND pp.approvalStatus = :approvalStatus"
    )
    Optional<Service> findPublicById(
            @Param("id") Long id,
            @Param("approvalStatus") ApprovalStatus approvalStatus
    );

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp",
            countQuery = "SELECT COUNT(s) FROM Service s"
    )
    Page<Service> findAdminAll(Pageable pageable);

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE s.category = :category",
            countQuery = "SELECT COUNT(s) FROM Service s WHERE s.category = :category"
    )
    Page<Service> findAdminByCategory(
            @Param("category") ServiceCategory category,
            Pageable pageable
    );

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE pp.approvalStatus = :approvalStatus",
            countQuery = "SELECT COUNT(s) FROM Service s JOIN s.providerProfile pp " +
                    "WHERE pp.approvalStatus = :approvalStatus"
    )
    Page<Service> findAdminByApprovalStatus(
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            Pageable pageable
    );

    @Query(
            value = "SELECT s FROM Service s JOIN FETCH s.providerProfile pp " +
                    "WHERE s.category = :category AND pp.approvalStatus = :approvalStatus",
            countQuery = "SELECT COUNT(s) FROM Service s JOIN s.providerProfile pp " +
                    "WHERE s.category = :category AND pp.approvalStatus = :approvalStatus"
    )
    Page<Service> findAdminByCategoryAndApprovalStatus(
            @Param("category") ServiceCategory category,
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            Pageable pageable
    );

    @Query("SELECT s FROM Service s JOIN FETCH s.providerProfile pp WHERE s.id = :id")
    Optional<Service> findByIdWithProvider(@Param("id") Long id);
}
