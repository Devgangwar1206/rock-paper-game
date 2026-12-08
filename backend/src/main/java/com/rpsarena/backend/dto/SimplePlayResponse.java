package com.rpsarena.backend.dto;

import java.util.List;

public record SimplePlayResponse(
        String playerMove,
        String aiMove,
        String outcome,
        PublicUserDto playerProfile,
        List<LeaderboardRowDto> leaderboard,
        int totalPlayers
) {
}
