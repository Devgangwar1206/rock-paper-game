package com.rpsarena.backend.repository;

import com.rpsarena.backend.model.PlayerEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PlayerRepository extends JpaRepository<PlayerEntity, String> {
    Optional<PlayerEntity> findByUsernameLower(String usernameLower);
}
