package com.serveease.backend.repository;

import com.serveease.backend.entity.ProviderAvailability;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;

public interface ProviderAvailabilityRepository
        extends JpaRepository<ProviderAvailability, Long> {

    List<ProviderAvailability> findByProviderProfile_Id(Long providerProfileId);

    Optional<ProviderAvailability> findByProviderProfile_IdAndDayOfWeek(
            Long providerProfileId, DayOfWeek dayOfWeek);
}