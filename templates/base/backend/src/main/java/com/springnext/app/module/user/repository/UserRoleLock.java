package com.springnext.app.module.user.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class UserRoleLock {

    private final JdbcTemplate jdbc;

    public UserRoleLock(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void acquire() {
        jdbc.execute("SELECT pg_advisory_xact_lock(734921805)");
    }
}
