package com.smartroad.repository;

import com.smartroad.model.Report;
import com.smartroad.model.enums.ReportStatus;
import com.smartroad.model.enums.Severity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for Report entity operations with rich query support.
 */
@Repository
public interface ReportRepository extends JpaRepository<Report, Integer>, JpaSpecificationExecutor<Report> {

    List<Report> findByWardWardId(Integer wardId);

    List<Report> findByStatus(ReportStatus status);

    List<Report> findByStatusNot(ReportStatus status);

    List<Report> findByCitizenUserId(Integer userId);

    Long countByCitizenUserId(Integer userId);

    Long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    Long countBySeverityAndStatusNot(Severity severity, ReportStatus status);

    Long countByStatusAndRepairedAtBetween(ReportStatus status, LocalDateTime start, LocalDateTime end);

    List<Report> findByStatusNotOrderByCreatedAtDesc(ReportStatus status, Pageable pageable);

    List<Report> findByWardWardIdAndStatusNot(Integer wardId, ReportStatus status);

    Long countByStatus(ReportStatus status);

    Long countBySeverity(Severity severity);

    Long countByAssignedWorkerUserId(Integer workerId);

    Long countByAssignedWorkerUserIdAndStatus(Integer workerId, ReportStatus status);

    List<Report> findByAssignedWorkerUserId(Integer workerId);

    /**
     * Count reports grouped by severity.
     */
    @Query("SELECT r.severity, COUNT(r) FROM Report r GROUP BY r.severity")
    List<Object[]> countGroupedBySeverity();

    /**
     * Count reports grouped by ward.
     */
    @Query("SELECT r.ward.wardName, COUNT(r) FROM Report r GROUP BY r.ward.wardName")
    List<Object[]> countGroupedByWard();

    /**
     * Count reports grouped by date (last N days).
     */
    @Query("SELECT CAST(r.createdAt AS date), COUNT(r) FROM Report r WHERE r.createdAt >= :since GROUP BY CAST(r.createdAt AS date) ORDER BY CAST(r.createdAt AS date)")
    List<Object[]> countGroupedByDate(@Param("since") LocalDateTime since);

    /**
     * Count reports grouped by month.
     */
    @Query("SELECT YEAR(r.createdAt), MONTH(r.createdAt), COUNT(r) FROM Report r WHERE r.createdAt >= :since GROUP BY YEAR(r.createdAt), MONTH(r.createdAt) ORDER BY YEAR(r.createdAt), MONTH(r.createdAt)")
    List<Object[]> countGroupedByMonth(@Param("since") LocalDateTime since);

    /**
     * Count repaired reports grouped by month.
     */
    @Query("SELECT YEAR(r.repairedAt), MONTH(r.repairedAt), COUNT(r) FROM Report r WHERE r.status = 'REPAIRED' AND r.repairedAt >= :since GROUP BY YEAR(r.repairedAt), MONTH(r.repairedAt) ORDER BY YEAR(r.repairedAt), MONTH(r.repairedAt)")
    List<Object[]> countRepairedGroupedByMonth(@Param("since") LocalDateTime since);

    /**
     * Find the most reported street name.
     */
    @Query("SELECT r.streetName, COUNT(r) as cnt FROM Report r WHERE r.streetName IS NOT NULL GROUP BY r.streetName ORDER BY cnt DESC")
    List<Object[]> findMostReportedStreets();

    /**
     * Count reports per citizen (top reporters).
     */
    @Query("SELECT r.citizen.userId, r.citizen.name, COUNT(r) as cnt, SUM(CASE WHEN r.severity = 'CRITICAL' THEN 1 ELSE 0 END) FROM Report r GROUP BY r.citizen.userId, r.citizen.name ORDER BY cnt DESC")
    List<Object[]> findTopCitizens();
}
