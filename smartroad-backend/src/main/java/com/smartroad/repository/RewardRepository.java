package com.smartroad.repository;

import com.smartroad.model.Reward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository for Reward entity operations.
 */
@Repository
public interface RewardRepository extends JpaRepository<Reward, Integer> {

    List<Reward> findByUserUserId(Integer userId);

    /**
     * Sum total points earned by a specific user.
     */
    @Query("SELECT COALESCE(SUM(r.pointsEarned), 0) FROM Reward r WHERE r.user.userId = :userId")
    Integer sumPointsByUserId(@Param("userId") Integer userId);
}
