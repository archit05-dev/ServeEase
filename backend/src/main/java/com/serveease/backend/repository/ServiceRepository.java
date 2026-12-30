package com.serveease.backend.repository;

import com.serveease.backend.entity.Service;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ServiceRepository
        extends JpaRepository<Service, Long> {

    List<Service> findByProviderProfile_Id(Long providerProfileId);

    List<Service> findByActiveTrue();
}