package com.springnext.app.module.admin;

import com.springnext.app.module.admin.service.AdminService;
import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import com.springnext.app.module.user.repository.UserRoleLock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private UserRepository users;

    @Mock
    private UserRoleLock roleLock;

    private AdminService adminService;

    @BeforeEach
    void setUp() {
        adminService = new AdminService(users, roleLock);
    }

    @Test
    void preventsSelfRoleChangeAndSelfDeletion() {
        UUID actorId = UUID.randomUUID();

        ResponseStatusException roleError = assertThrows(
                ResponseStatusException.class, () -> adminService.updateRole(actorId, actorId, Role.USER)
        );
        assertEquals(HttpStatus.BAD_REQUEST, roleError.getStatusCode());

        ResponseStatusException deleteError = assertThrows(
                ResponseStatusException.class, () -> adminService.deleteUser(actorId, actorId)
        );
        assertEquals(HttpStatus.BAD_REQUEST, deleteError.getStatusCode());
    }

    @Test
    void preventsDemotingLastAdmin() {
        UUID actorId = UUID.randomUUID();
        User target = new User("only-admin@example.com", "hash", Role.ADMIN);
        when(users.findById(target.getId())).thenReturn(Optional.of(target));
        when(users.countByRole(Role.ADMIN)).thenReturn(1L);

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> adminService.updateRole(actorId, target.getId(), Role.USER)
        );
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
    }

    @Test
    void deletesStandardUserSuccessfully() {
        UUID actorId = UUID.randomUUID();
        User target = new User("member@example.com", "hash", Role.USER);
        when(users.findById(target.getId())).thenReturn(Optional.of(target));

        adminService.deleteUser(actorId, target.getId());
        verify(users).delete(target);
    }
}
