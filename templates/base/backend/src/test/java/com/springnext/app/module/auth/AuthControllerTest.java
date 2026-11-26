package com.springnext.app.module.auth;

import com.springnext.app.common.config.SecurityConfig;
import com.springnext.app.common.security.JwtAuthenticationFilter;
import com.springnext.app.common.security.JwtService;
import com.springnext.app.module.auth.controller.AuthController;
import com.springnext.app.module.auth.dto.AuthRequests;
import com.springnext.app.module.auth.service.AuthService;
import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = "springnext.jwt.secret=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")
class AuthControllerTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserRepository users;

    private String tokenFor(Role role) {
        UUID userId = UUID.randomUUID();
        User user = org.mockito.Mockito.mock(User.class);
        when(user.getId()).thenReturn(userId);
        when(user.getRole()).thenReturn(role);
        when(users.findById(userId)).thenReturn(Optional.of(user));
        return new JwtService(SECRET, java.time.Duration.ofHours(1)).issue(userId);
    }

    @Test
    void loginReturnsTokenInsideSuccessEnvelope() throws Exception {
        when(authService.login(any())).thenReturn(Map.of("token", "signed-token"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"user@example.com","password":"long-enough-password"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.token").value("signed-token"));
    }

    @Test
    void invalidCredentialsReturnFieldErrorsInEnvelopeData() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"not-an-email","password":"short"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.data.email").exists())
                .andExpect(jsonPath("$.data.password").exists());
    }

    @Test
    void meRequiresAuthenticationAndReturnsProfileEnvelope() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

        UUID userId = UUID.randomUUID();
        String token = tokenForUser(userId, Role.ADMIN);
        when(authService.me(any())).thenReturn(
                new AuthRequests.UserProfile(userId, "admin@example.com", Role.ADMIN, Instant.now())
        );

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("admin@example.com"))
                .andExpect(jsonPath("$.data.role").value("ADMIN"));
    }

    @Test
    void changePasswordRequiresAuthentication() throws Exception {
        String token = tokenFor(Role.USER);
        when(authService.changePassword(any(), any())).thenReturn(Map.of("updated", "true"));

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"old-long-password","newPassword":"new-long-password"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.updated").value("true"));
    }

    @Test
    void malformedJwtReturnsUnauthorizedEnvelope() throws Exception {
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void authenticatedNonAdminReceivesForbiddenEnvelope() throws Exception {
        String token = tokenFor(Role.USER);

        mockMvc.perform(get("/api/admin/probe").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    private String tokenForUser(UUID userId, Role role) {
        User user = org.mockito.Mockito.mock(User.class);
        when(user.getId()).thenReturn(userId);
        when(user.getRole()).thenReturn(role);
        when(users.findById(userId)).thenReturn(Optional.of(user));
        return new JwtService(SECRET, java.time.Duration.ofHours(1)).issue(userId);
    }
}
