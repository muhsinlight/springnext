package com.springnext.app.module.user.repository;

import com.springnext.app.module.user.entity.Role;
import com.springnext.app.module.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByRole(Role role);

    Page<User> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);
}
