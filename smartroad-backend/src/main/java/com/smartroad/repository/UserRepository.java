package com.smartroad.repository;

import com.smartroad.model.User;
import com.smartroad.model.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for User entity operations.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Integer> {

    Optional<User> findByMobile(String mobile);

    Optional<User> findByEmail(String email);

    boolean existsByMobile(String mobile);

    List<User> findByRole(Role role);

    List<User> findByRoleAndWardWardId(Role role, Integer wardId);

    List<User> findTop10ByRoleOrderByPointsDesc(Role role);
}
