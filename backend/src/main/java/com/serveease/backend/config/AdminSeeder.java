package com.serveease.backend.config;

import com.serveease.backend.entity.Role;
import com.serveease.backend.entity.User;
import com.serveease.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Controlled initial ADMIN provisioning.
 * Runs only when `app.admin.seed.enabled=true` (ADMIN_SEED_ENABLED=true).
 * Credentials must be provided through environment variables.
 * Never overwrites an existing account.
 */
@Component
@ConditionalOnProperty(name = "app.admin.seed.enabled", havingValue = "true")
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String name;
    private final String email;
    private final String phone;
    private final String password;

    public AdminSeeder(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.seed.name}") String name,
            @Value("${app.admin.seed.email}") String email,
            @Value("${app.admin.seed.phone}") String phone,
            @Value("${app.admin.seed.password}") String password) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank()
                || phone == null || phone.isBlank()
                || password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "Admin seeding is enabled, but ADMIN_SEED_EMAIL, ADMIN_SEED_PHONE, and ADMIN_SEED_PASSWORD must all be set."
            );
        }

        if (password.length() < 8) {
            throw new IllegalStateException(
                    "ADMIN_SEED_PASSWORD must be at least 8 characters."
            );
        }

        String normalizedEmail = email.trim().toLowerCase();
        String normalizedPhone = phone.replaceAll("[\\s-]", "").trim();
        String displayName = (name == null || name.isBlank())
                ? "ServeEase Admin"
                : name.trim();

        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            log.info("Admin seed skipped: account with configured email already exists.");
            return;
        }

        if (userRepository.existsByPhone(normalizedPhone)) {
            log.warn("Admin seed skipped: configured phone number is already in use.");
            return;
        }

        User admin = new User(
                displayName,
                normalizedEmail,
                normalizedPhone,
                passwordEncoder.encode(password),
                Role.ADMIN
        );

        userRepository.save(admin);
        log.info("Initial ADMIN account provisioned successfully.");
    }
}
