package com.rpsarena.backend.dto;

public record LeaderboardRowDto(
        int rankPosition,
        String userId,
        String username,
        String avatar,
        String tier,
        int level,
        int wins,
        int losses,
        int draws,
        int totalMatches,
        double winRate,
        int rating,
        int bestStreak,
        int currentStreak
) {
}
