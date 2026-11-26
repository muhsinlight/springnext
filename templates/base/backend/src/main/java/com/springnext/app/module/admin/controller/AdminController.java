package com.springnext.app.module.admin.controller;

import com.springnext.app.common.response.ApiResponse;
import com.springnext.app.module.admin.dto.AdminDtos;
import com.springnext.app.module.admin.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin", description = "Yalnızca ADMIN rolüne açık kullanıcı ve sistem yönetimi")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/stats")
    @Operation(summary = "Kullanıcı sayıları ve sistem özetini döndürür")
    public ApiResponse<AdminDtos.AdminStats> stats() {
        return ApiResponse.success(adminService.stats());
    }

    @GetMapping("/users")
    @Operation(summary = "Kullanıcıları en yeniden eskiye sayfalı listeler")
    public ApiResponse<Page<AdminDtos.UserSummary>> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, Math.min(size, 100)));
        return ApiResponse.success(adminService.listUsers(pageable));
    }

    @PatchMapping("/users/{id}/role")
    @Operation(summary = "Seçilen kullanıcının rolünü günceller")
    public ApiResponse<AdminDtos.UserSummary> updateRole(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody AdminDtos.UpdateRoleRequest request
    ) {
        UUID actorId = UUID.fromString(authentication.getName());
        return ApiResponse.success(adminService.updateRole(actorId, id, request.role()));
    }

    @DeleteMapping("/users/{id}")
    @Operation(summary = "Seçilen kullanıcıyı siler")
    public ApiResponse<Map<String, String>> deleteUser(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        UUID actorId = UUID.fromString(authentication.getName());
        adminService.deleteUser(actorId, id);
        return ApiResponse.success(Map.of("deleted", id.toString()));
    }
}
