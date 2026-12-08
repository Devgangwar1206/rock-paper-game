package com.rpsarena.backend.repository;

import com.rpsarena.backend.model.MatchHistoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface MatchHistoryRepository extends JpaRepository<MatchHistoryEntity, String> {
    List<MatchHistoryEntity> findByCreatedAtGreaterThanEqual(Instant cutoff);
}
