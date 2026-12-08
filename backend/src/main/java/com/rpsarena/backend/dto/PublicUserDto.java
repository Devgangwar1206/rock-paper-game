package com.rpsarena.backend.dto;

import java.util.List;
import java.util.Map;

public record PublicUserDto(
        String id,
        String username,
        String email,
        String avatar,
        String bio,
        String createdAt,
        PlayerStatsDto stats,
        List<Map<String, String>> achievements
) {
}
