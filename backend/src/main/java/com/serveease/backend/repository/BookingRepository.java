package com.serveease.backend.repository;

import com.serveease.backend.entity.Booking;
import com.serveease.backend.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository
        extends JpaRepository<Booking, Long> {

    List<Booking> findByCustomer_Id(Long customerId);

    List<Booking> findByService_ProviderProfile_Id(Long providerProfileId);

    List<Booking> findByStatus(BookingStatus status);
}