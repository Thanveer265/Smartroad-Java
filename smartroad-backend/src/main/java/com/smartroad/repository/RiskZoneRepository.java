package com.smartroad.repository;

import com.smartroad.model.RiskZone;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RiskZoneRepository extends JpaRepository<RiskZone, Integer> {
    List<RiskZone> findByWardWardId(Integer wardId);
}
