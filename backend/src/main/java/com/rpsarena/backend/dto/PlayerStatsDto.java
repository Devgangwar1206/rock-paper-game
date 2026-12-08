package com.rpsarena.backend.dto;

public record PlayerStatsDto(
        int totalMatches,
        int wins,
        int losses,
        int draws,
        int currentStreak,
        int bestStreak,
        int bestSurvivalStreak,
        int rating,
        int xp,
        int level,
        String rank
) {
}
