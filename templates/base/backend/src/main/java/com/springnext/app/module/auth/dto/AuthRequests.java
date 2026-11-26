package com.springnext.app.module.auth.dto;

import com.springnext.app.module.user.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class AuthRequests {

    private AuthRequests() {
    }

    public record Credentials(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 10, max = 72) String password
    ) {
    }

    public record ChangePassword(
            @NotBlank @Size(min = 10, max = 72) String currentPassword,
            @NotBlank @Size(min = 10, max = 72) String newPassword
    ) {
    }

    public record UserProfile(
            UUID id,
            String email,
            Role role,
            Instant createdAt
    ) {
    }
}
