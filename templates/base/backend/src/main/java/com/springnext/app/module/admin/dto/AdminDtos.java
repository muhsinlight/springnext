package com.springnext.app.module.admin.dto;

import com.springnext.app.module.user.entity.Role;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.UUID;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record AdminStats(
            long totalUsers,
            long adminCount,
            long userCount,
            String status
    ) {
    }

    public record UserSummary(
            UUID id,
            String email,
            Role role,
            Instant createdAt
    ) {
    }

    public record UpdateRoleRequest(
            @NotNull Role role
    ) {
    }
}
