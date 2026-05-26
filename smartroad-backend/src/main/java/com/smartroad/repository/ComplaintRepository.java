package com.smartroad.repository;

import com.smartroad.model.Complaint;
import com.smartroad.model.enums.DeliveryStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Complaint entity operations.
 */
@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Integer> {

    List<Complaint> findByDeliveryStatus(DeliveryStatus status);

    Optional<Complaint> findByReportReportId(Integer reportId);

    Long countByDeliveryStatus(DeliveryStatus status);
}
