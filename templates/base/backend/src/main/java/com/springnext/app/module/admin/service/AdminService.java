package com.springnext.app.module.admin.service;

import com.springnext.app.module.admin.dto.AdminDtos;
import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import com.springnext.app.module.user.repository.UserRoleLock;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

@Service
public class AdminService {

    private final UserRepository users;

    private final UserRoleLock roleLock;

    public AdminService(UserRepository users, UserRoleLock roleLock) {
        this.roleLock = roleLock;
        this.users = users;
    }

    public AdminDtos.AdminStats stats() {
        long total = users.count();
        long admins = users.countByRole(Role.ADMIN);
        long standard = users.countByRole(Role.USER);
        return new AdminDtos.AdminStats(total, admins, standard, "UP");
    }

    public Page<AdminDtos.UserSummary> listUsers(Pageable pageable) {
        return users.findAllByOrderByCreatedAtDescIdDesc(pageable).map(AdminService::toSummary);
    }

    @Transactional
    public AdminDtos.UserSummary updateRole(UUID actorId, UUID targetId, Role role) {
        if (actorId.equals(targetId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot change your own role");
        }
        roleLock.acquire();
        User target = users.findById(targetId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (target.getRole() == Role.ADMIN && role != Role.ADMIN && users.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot demote the last remaining admin");
        }
        target.setRole(role);
        return toSummary(users.save(target));
    }

    @Transactional
    public void deleteUser(UUID actorId, UUID targetId) {
        if (actorId.equals(targetId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot delete your own account");
        }
        roleLock.acquire();
        User target = users.findById(targetId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (target.getRole() == Role.ADMIN && users.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete the last remaining admin");
        }
        users.delete(target);
    }

    private static AdminDtos.UserSummary toSummary(User user) {
        Role role = user.getRole() == null ? Role.USER : user.getRole();
        return new AdminDtos.UserSummary(user.getId(), user.getEmail(), role, user.getCreatedAt());
    }
}
