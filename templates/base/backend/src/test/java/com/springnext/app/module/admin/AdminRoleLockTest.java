package com.springnext.app.module.admin;

import com.springnext.app.module.admin.service.AdminService;
import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import com.springnext.app.module.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "SPRINGNEXT_TEST_POSTGRES", matches = "true")
class AdminRoleLockTest {

    @Autowired
    private AdminService admin;

    @Autowired
    private UserRepository users;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PlatformTransactionManager transactions;

    @Test
    void roleChangesHoldTheLockUntilCommit() {
        verifyLock(false);
    }

    @Test
    void deletionsHoldTheLockUntilCommit() {
        verifyLock(true);
    }

    private void verifyLock(boolean delete) {
        var operation = new TransactionTemplate(transactions);
        var observer = new TransactionTemplate(transactions);
        observer.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        operation.executeWithoutResult(status -> {
            var target = users.save(new User(UUID.randomUUID() + "@example.test", "hash", Role.USER));
            if (delete) {
                admin.deleteUser(UUID.randomUUID(), target.getId());
            } else {
                admin.updateRole(UUID.randomUUID(), target.getId(), Role.ADMIN);
            }
            Boolean available = observer.execute(ignored -> jdbc.queryForObject(
                    "SELECT pg_try_advisory_xact_lock(734921805)", Boolean.class
            ));
            assertEquals(Boolean.FALSE, available);
            status.setRollbackOnly();
        });
    }
}
