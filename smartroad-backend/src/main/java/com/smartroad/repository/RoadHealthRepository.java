package com.smartroad.repository;

import com.smartroad.model.RoadHealth;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for RoadHealth entity operations.
 */
@Repository
public interface RoadHealthRepository extends JpaRepository<RoadHealth, Integer> {

    Optional<RoadHealth> findByStreetNameAndWardWardId(String streetName, Integer wardId);

    List<RoadHealth> findByWardWardId(Integer wardId);
}
