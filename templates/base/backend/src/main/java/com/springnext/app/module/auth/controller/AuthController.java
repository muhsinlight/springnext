package com.springnext.app.module.auth.controller;

import com.springnext.app.common.response.ApiResponse;
import com.springnext.app.module.auth.dto.AuthRequests;
import com.springnext.app.module.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth", description = "Kayıt, giriş, oturum profili ve parola işlemleri")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Yeni kullanıcı kaydı (ilk kullanıcı otomatik ADMIN olur)")
    public ResponseEntity<ApiResponse<Map<String, String>>> register(
            @Valid @RequestBody AuthRequests.Credentials credentials
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(authService.register(credentials)));
    }

    @PostMapping("/login")
    @Operation(summary = "E-posta ve parola ile giriş yapıp JWT üretir")
    public ApiResponse<Map<String, String>> login(@Valid @RequestBody AuthRequests.Credentials credentials) {
        return ApiResponse.success(authService.login(credentials));
    }

    @GetMapping("/me")
    @Operation(summary = "Aktif kullanıcının profil ve rol bilgilerini döndürür")
    public ApiResponse<AuthRequests.UserProfile> me(Authentication authentication) {
        return ApiResponse.success(authService.me(UUID.fromString(authentication.getName())));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Aktif kullanıcının parolasını günceller")
    public ApiResponse<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody AuthRequests.ChangePassword request
    ) {
        return ApiResponse.success(authService.changePassword(UUID.fromString(authentication.getName()), request));
    }
}
