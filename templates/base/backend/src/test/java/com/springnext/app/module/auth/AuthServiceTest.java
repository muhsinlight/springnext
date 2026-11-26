package com.springnext.app.module.auth;

import com.springnext.app.common.security.JwtService;
import com.springnext.app.module.auth.dto.AuthRequests;
import com.springnext.app.module.auth.service.AuthService;
import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import com.springnext.app.module.user.repository.UserRoleLock;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    @Mock
    private UserRepository users;

    private BCryptPasswordEncoder passwordEncoder;
    @Mock
    private UserRoleLock roleLock;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService(SECRET, Duration.ofHours(1));
        authService = new AuthService(users, passwordEncoder, jwtService, roleLock);
    }

    @Test
    void firstRegisteredUserBecomesAdminAndLoginIssuesIdentityToken() {
        var credentials = new AuthRequests.Credentials(" Admin@Example.com ", "long-enough-password");
        when(users.existsByEmail("admin@example.com")).thenReturn(false);
        when(users.count()).thenReturn(0L);
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var registered = authService.register(credentials);
        assertEquals("admin@example.com", registered.get("email"));
        assertEquals("ADMIN", registered.get("role"));
        verify(users).save(any(User.class));

        UUID userId = UUID.randomUUID();
        User storedUser = org.mockito.Mockito.mock(User.class);
        when(storedUser.getId()).thenReturn(userId);
        when(storedUser.getPasswordHash()).thenReturn(passwordEncoder.encode("long-enough-password"));
        when(users.findByEmail("admin@example.com")).thenReturn(Optional.of(storedUser));
        String token = authService.login(new AuthRequests.Credentials("admin@example.com", "long-enough-password"))
                .get("token");

        assertEquals(userId, jwtService.parseSubject(token));
    }

    @Test
    void subsequentRegisteredUsersReceiveStandardUserRole() {
        var credentials = new AuthRequests.Credentials("member@example.com", "long-enough-password");
        when(users.existsByEmail("member@example.com")).thenReturn(false);
        when(users.count()).thenReturn(1L);
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var registered = authService.register(credentials);
        assertEquals("USER", registered.get("role"));
    }

    @Test
    void duplicateRegistrationReturnsConflictIncludingDatabaseRace() {
        var credentials = new AuthRequests.Credentials("user@example.com", "long-enough-password");
        when(users.existsByEmail("user@example.com")).thenReturn(true);
        ResponseStatusException existing = assertThrows(
                ResponseStatusException.class, () -> authService.register(credentials)
        );
        assertEquals(HttpStatus.CONFLICT, existing.getStatusCode());

        when(users.existsByEmail("user@example.com")).thenReturn(false);
        when(users.count()).thenReturn(1L);
        when(users.save(any(User.class))).thenThrow(new DataIntegrityViolationException("unique constraint"));
        ResponseStatusException concurrent = assertThrows(
                ResponseStatusException.class, () -> authService.register(credentials)
        );
        assertEquals(HttpStatus.CONFLICT, concurrent.getStatusCode());
    }

    @Test
    void loginRejectsWrongPassword() {
        User storedUser = org.mockito.Mockito.mock(User.class);
        when(storedUser.getPasswordHash()).thenReturn(passwordEncoder.encode("different-password"));
        when(users.findByEmail("user@example.com")).thenReturn(Optional.of(storedUser));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () ->
                authService.login(new AuthRequests.Credentials("user@example.com", "long-enough-password"))
        );
        assertTrue(exception.getStatusCode().isSameCodeAs(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void changePasswordVerifiesCurrentPasswordAndSavesNewHash() {
        User user = new User("user@example.com", passwordEncoder.encode("current-password"), Role.USER);
        when(users.findById(user.getId())).thenReturn(Optional.of(user));
        when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        authService.changePassword(user.getId(), new AuthRequests.ChangePassword("current-password", "brand-new-password"));
        assertTrue(passwordEncoder.matches("brand-new-password", user.getPasswordHash()));
    }
}
