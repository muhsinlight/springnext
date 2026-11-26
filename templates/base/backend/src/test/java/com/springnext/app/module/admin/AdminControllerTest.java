package com.springnext.app.module.admin;

import com.springnext.app.common.config.SecurityConfig;
import com.springnext.app.common.security.JwtAuthenticationFilter;
import com.springnext.app.common.security.JwtService;
import com.springnext.app.module.admin.controller.AdminController;
import com.springnext.app.module.admin.dto.AdminDtos;
import com.springnext.app.module.admin.service.AdminService;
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

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = "springnext.jwt.secret=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")
class AdminControllerTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AdminService adminService;

    @MockitoBean
    private UserRepository users;

    private String tokenFor(Role role) {
        UUID userId = UUID.randomUUID();
        User user = org.mockito.Mockito.mock(User.class);
        when(user.getId()).thenReturn(userId);
        when(user.getRole()).thenReturn(role);
        when(users.findById(userId)).thenReturn(Optional.of(user));
        return new JwtService(SECRET, Duration.ofHours(1)).issue(userId);
    }

    @Test
    void adminCanFetchStatsAndUsers() throws Exception {
        String adminToken = tokenFor(Role.ADMIN);
        UUID userId = UUID.randomUUID();
        when(adminService.stats()).thenReturn(new AdminDtos.AdminStats(2, 1, 1, "UP"));
        when(adminService.listUsers(any())).thenReturn(new PageImpl<>(java.util.List.of(
                new AdminDtos.UserSummary(userId, "admin@example.com", Role.ADMIN, Instant.now())
        ), PageRequest.of(0, 20), 1));

        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalUsers").value(2))
                .andExpect(jsonPath("$.data.status").value("UP"));

        mockMvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].email").value("admin@example.com"))
                .andExpect(jsonPath("$.data.content[0].role").value("ADMIN"));
    }

    @Test
    void adminCanUpdateRoleAndDeleteUser() throws Exception {
        String adminToken = tokenFor(Role.ADMIN);
        UUID targetId = UUID.randomUUID();
        when(adminService.updateRole(any(), eq(targetId), eq(Role.ADMIN))).thenReturn(
                new AdminDtos.UserSummary(targetId, "member@example.com", Role.ADMIN, Instant.now())
        );

        mockMvc.perform(patch("/api/admin/users/" + targetId + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"ADMIN"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"));

        mockMvc.perform(delete("/api/admin/users/" + targetId).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.deleted").value(targetId.toString()));

        verify(adminService).deleteUser(any(), eq(targetId));
    }

    @Test
    void standardUserIsForbiddenFromAdminEndpoints() throws Exception {
        String userToken = tokenFor(Role.USER);

        mockMvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }
}
