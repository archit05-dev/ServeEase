package com.serveease.backend.repository;

import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository
        extends JpaRepository<Booking, Long> {

    List<Booking> findByCustomer_Id(Long customerId);

    List<Booking> findByService_ProviderProfile_Id(Long providerProfileId);

    List<Booking> findByStatus(BookingStatus status);

    @Query(
            "SELECT b FROM Booking b " +
            "JOIN FETCH b.service s " +
            "JOIN FETCH s.providerProfile pp " +
            "WHERE b.customer.id = :customerId " +
            "ORDER BY b.startTime DESC, b.id DESC"
    )
    List<Booking> findByCustomer_IdOrderByStartTimeDescIdDesc(
            @Param("customerId") Long customerId
    );

    @Query(
            "SELECT b FROM Booking b " +
            "JOIN FETCH b.customer c " +
            "JOIN FETCH b.service s " +
            "JOIN FETCH s.providerProfile pp " +
            "WHERE pp.id = :providerProfileId " +
            "ORDER BY b.startTime DESC, b.id DESC"
    )
    List<Booking> findByService_ProviderProfile_IdOrderByStartTimeDescIdDesc(
            @Param("providerProfileId") Long providerProfileId
    );

    @Query(
            "SELECT b FROM Booking b " +
            "JOIN FETCH b.customer c " +
            "JOIN FETCH b.service s " +
            "JOIN FETCH s.providerProfile pp " +
            "WHERE b.id = :id"
    )
    Optional<Booking> findByIdWithDetails(@Param("id") Long id);

    @Query(
            "SELECT b FROM Booking b " +
            "WHERE b.service.providerProfile.id = :providerProfileId " +
            "AND b.status IN :blockingStatuses " +
            "AND b.startTime < :newEnd " +
            "AND b.endTime > :newStart"
    )
    List<Booking> findOverlappingBookings(
            @Param("providerProfileId") Long providerProfileId,
            @Param("blockingStatuses") Collection<BookingStatus> blockingStatuses,
            @Param("newStart") LocalDateTime newStart,
            @Param("newEnd") LocalDateTime newEnd
    );

    @Query(
            value = "SELECT b FROM Booking b " +
                    "JOIN FETCH b.customer c " +
                    "JOIN FETCH b.service s " +
                    "JOIN FETCH s.providerProfile pp",
            countQuery = "SELECT COUNT(b) FROM Booking b"
    )
    org.springframework.data.domain.Page<Booking> findAdminAll(
            org.springframework.data.domain.Pageable pageable
    );

    @Query(
            value = "SELECT b FROM Booking b " +
                    "JOIN FETCH b.customer c " +
                    "JOIN FETCH b.service s " +
                    "JOIN FETCH s.providerProfile pp " +
                    "WHERE b.status = :status",
            countQuery = "SELECT COUNT(b) FROM Booking b WHERE b.status = :status"
    )
    org.springframework.data.domain.Page<Booking> findAdminByStatus(
            @Param("status") BookingStatus status,
            org.springframework.data.domain.Pageable pageable
    );
}
