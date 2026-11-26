package com.springnext.app.module.auth.service;

import com.springnext.app.common.security.JwtService;
import com.springnext.app.module.auth.dto.AuthRequests;
import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import com.springnext.app.module.user.repository.UserRoleLock;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserRoleLock roleLock;

    public AuthService(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            UserRoleLock roleLock
    ) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.roleLock = roleLock;
    }

    @Transactional
    public Map<String, String> register(AuthRequests.Credentials credentials) {
        roleLock.acquire();
        ensureBcryptLength(credentials.password());
        String email = credentials.email().trim().toLowerCase(java.util.Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        Role assignedRole = users.count() == 0 ? Role.ADMIN : Role.USER;
        try {
            users.save(new User(email, passwordEncoder.encode(credentials.password()), assignedRole));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        return Map.of("email", email, "role", assignedRole.name());
    }

    public Map<String, String> login(AuthRequests.Credentials credentials) {
        ensureBcryptLength(credentials.password());
        String email = credentials.email().trim().toLowerCase(java.util.Locale.ROOT);
        User user = users.findByEmail(email)
                .filter(candidate -> passwordEncoder.matches(credentials.password(), candidate.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        return Map.of("token", jwtService.issue(user.getId()));
    }

    public AuthRequests.UserProfile me(UUID userId) {
        User user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid session"));
        Role role = user.getRole() == null ? Role.USER : user.getRole();
        return new AuthRequests.UserProfile(user.getId(), user.getEmail(), role, user.getCreatedAt());
    }

    public Map<String, String> changePassword(UUID userId, AuthRequests.ChangePassword request) {
        ensureBcryptLength(request.currentPassword());
        ensureBcryptLength(request.newPassword());
        User user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid session"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        users.save(user);
        return Map.of("updated", "true");
    }

    private static void ensureBcryptLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at most 72 UTF-8 bytes");
        }
    }
}
