package com.smartroad.repository;

import com.smartroad.model.Detection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository for Detection entity operations.
 */
@Repository
public interface DetectionRepository extends JpaRepository<Detection, Integer> {

    Optional<Detection> findByReportReportId(Integer reportId);
}
