package com.rpsarena.backend.dto;

public record PlayerComparisonDto(
        LeaderboardRowDto player1,
        LeaderboardRowDto player2,
        int ratingDiff,
        double winRateDiff,
        int winsDiff,
        String leader
) {
}
