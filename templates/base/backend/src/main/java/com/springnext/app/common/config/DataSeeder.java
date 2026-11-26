package com.springnext.app.common.config;

import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Locale;

@Configuration
public class DataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    @ConditionalOnBean({UserRepository.class, PasswordEncoder.class})
    ApplicationRunner seedDefaultAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${springnext.seed.enabled:false}") boolean enabled,
            @Value("${springnext.seed.admin-email:}") String adminEmail,
            @Value("${springnext.seed.admin-password:}") String adminPassword
    ) {
        return args -> {
            if (!enabled) {
                return;
            }
            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                throw new IllegalStateException(
                        "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required when SEED_DEFAULT_ADMIN is enabled."
                );
            }
            if (userRepository.count() > 0) {
                return;
            }
            String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
            userRepository.save(new User(normalizedEmail, passwordEncoder.encode(adminPassword), Role.ADMIN));
            log.info("Varsayilan ADMIN kullanicisi olusturuldu: {}", normalizedEmail);
        };
    }
}
