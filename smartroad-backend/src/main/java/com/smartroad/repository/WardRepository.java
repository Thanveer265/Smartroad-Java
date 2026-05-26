package com.smartroad.repository;

import com.smartroad.model.Ward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository for Ward entity operations.
 */
@Repository
public interface WardRepository extends JpaRepository<Ward, Integer> {
}
