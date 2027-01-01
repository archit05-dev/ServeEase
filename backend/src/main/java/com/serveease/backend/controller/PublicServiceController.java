package com.serveease.backend.controller;

import com.serveease.backend.dto.common.PagedResponse;
import com.serveease.backend.dto.service.PublicServiceResponse;
import com.serveease.backend.service.PublicServiceDiscoveryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/services")
public class PublicServiceController {

    private final PublicServiceDiscoveryService discoveryService;

    public PublicServiceController(
            PublicServiceDiscoveryService discoveryService) {
        this.discoveryService = discoveryService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<PublicServiceResponse>> listServices(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {

        PagedResponse<PublicServiceResponse> response =
                discoveryService.listServices(category, search, page, size);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PublicServiceResponse> getServiceById(
            @PathVariable Long id) {

        return ResponseEntity.ok(discoveryService.getServiceById(id));
    }
}
